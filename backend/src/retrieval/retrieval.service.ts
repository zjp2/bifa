import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { EmbeddingService, type EmbeddingOverride } from './embedding.service';
import { chunkHtml, htmlToText } from './chunking';

export type RelatedBy = 'tag' | 'date' | 'highlight';

export interface SearchParams {
  query: string;
  journalId?: string;
  chapterId?: string;
  dateFrom?: Date;
  dateTo?: Date;
  tags?: string[];
  topK?: number;
  excludeEntryId?: string;
}

interface ChunkRow {
  id: string;
  seq: number;
  text: string;
  highlight: string | null;
  embedding: Prisma.JsonValue;
  entry: {
    id: string;
    title: string | null;
    subtitle: string | null;
    tags: Prisma.JsonValue;
    date: Date;
    chapter: {
      id: string;
      name: string;
      journal: { id: string; name: string };
    };
  };
}

/** 条目的出处信息：检索命中与第二跳都只需要这些 */
interface EntryBrief {
  id: string;
  title: string | null;
  subtitle: string | null;
  tags: Prisma.JsonValue;
  date: Date;
  chapter: { id: string; name: string; journal: { id: string; name: string } };
}

interface EntryRow extends EntryBrief {
  content: string | null;
}

/** 第二跳按日期找相邻条目时用的窗口 */
const DATE_WINDOW_DAYS = 7;

function describe(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

function parseTags(tags: Prisma.JsonValue): string[] {
  return Array.isArray(tags)
    ? tags.filter((t): t is string => typeof t === 'string')
    : [];
}

function round(n: number): number {
  return Math.round(n * 1000) / 1000;
}

/** 提问切成词：中文按二元切，标识符（函数名、正则、编号）整体保留 */
export function tokenize(query: string): string[] {
  const lower = query.toLowerCase();
  const tokens = new Set<string>();
  for (const m of lower.matchAll(/[a-z0-9_./+-]{2,}/g)) tokens.add(m[0]);
  const cjk = lower.replace(/[^\u4e00-\u9fff]/g, '');
  if (cjk.length === 1) tokens.add(cjk);
  for (let i = 0; i + 1 < cjk.length; i++) tokens.add(cjk.slice(i, i + 2));
  return [...tokens];
}

function keywordScore(tokens: string[], row: ChunkRow): number {
  if (tokens.length === 0) return 0;
  const text = row.text.toLowerCase();
  const title = (row.entry.title ?? '').toLowerCase();
  const subtitle = (row.entry.subtitle ?? '').toLowerCase();
  const tags = parseTags(row.entry.tags).map((t) => t.toLowerCase());
  const highlight = (row.highlight ?? '').toLowerCase();
  let score = 0;
  for (const token of tokens) {
    if (text.includes(token)) score += 1;
    if (title.includes(token) || subtitle.includes(token)) score += 1.5;
    if (tags.some((t) => t.includes(token))) score += 1.5;
    if (highlight.includes(token)) score += 1;
  }
  return score / tokens.length;
}

function cosine(a: number[], b: Prisma.JsonValue): number | null {
  if (!Array.isArray(b) || b.length !== a.length || a.length === 0) return null;
  let dot = 0;
  let na = 0;
  let nb = 0;
  for (let i = 0; i < a.length; i++) {
    const y = b[i];
    if (typeof y !== 'number') return null;
    dot += a[i] * y;
    na += a[i] * a[i];
    nb += y * y;
  }
  return na === 0 || nb === 0 ? 0 : dot / Math.sqrt(na * nb);
}

function brief(entry: EntryBrief) {
  return {
    entryId: entry.id,
    title: entry.title,
    subtitle: entry.subtitle,
    date: entry.date.toISOString().slice(0, 10),
    tags: parseTags(entry.tags),
    journal: { id: entry.chapter.journal.id, name: entry.chapter.journal.name },
    chapter: { id: entry.chapter.id, name: entry.chapter.name },
  };
}

@Injectable()
export class RetrievalService {
  private readonly logger = new Logger(RetrievalService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly embedding: EmbeddingService,
  ) {}

  /** 当前检索模式：配了嵌入接口就是混合检索，否则只有关键词 */
  get mode(): 'hybrid' | 'keyword' {
    return this.embedding.enabled ? 'hybrid' : 'keyword';
  }

  /** 重建一个条目的片段索引；向量化失败时只存文字，检索退回关键词 */
  async indexEntry(
    entryId: string,
    embedOverride?: EmbeddingOverride,
  ): Promise<number> {
    const entry = await this.prisma.entry.findUnique({
      where: { id: entryId },
    });
    if (!entry) return 0;
    const chunks = chunkHtml(entry.content ?? '');
    let vectors: number[][] | null = null;
    if (this.embedding.enabledWith(embedOverride) && chunks.length > 0) {
      try {
        vectors = await this.embedding.embed(
          chunks.map((c) =>
            entry.title ? `${entry.title}｜${c.text}` : c.text,
          ),
          embedOverride,
        );
      } catch (e) {
        this.logger.warn(
          `条目 ${entryId} 向量化失败，只建关键词索引：${describe(e)}`,
        );
      }
    }
    await this.prisma.$transaction(async (tx) => {
      await tx.entryChunk.deleteMany({ where: { entryId } });
      if (chunks.length === 0) return;
      await tx.entryChunk.createMany({
        data: chunks.map((c, i) => ({
          entryId,
          seq: c.seq,
          text: c.text,
          highlight: c.highlight,
          embedding: vectors ? vectors[i] : undefined,
        })),
      });
    });
    return chunks.length;
  }

  /** 删除条目时清掉它的片段 */
  async forgetEntry(entryId: string): Promise<void> {
    await this.prisma.entryChunk.deleteMany({ where: { entryId } });
  }

  /** 重建某个用户的全部索引（配好嵌入接口后用它补向量） */
  async reindexUser(userId: string, embedOverride?: EmbeddingOverride) {
    const entries = await this.prisma.entry.findMany({
      where: { chapter: { journal: { ownerId: userId } } },
      select: { id: true },
    });
    let chunks = 0;
    for (const e of entries)
      chunks += await this.indexEntry(e.id, embedOverride);
    return {
      entries: entries.length,
      chunks,
      mode: this.embedding.enabledWith(embedOverride) ? 'hybrid' : 'keyword',
    };
  }

  private async loadChunks(
    userId: string,
    params: SearchParams,
  ): Promise<ChunkRow[]> {
    const where: Prisma.EntryChunkWhereInput = {
      entry: {
        ...(params.excludeEntryId
          ? { id: { not: params.excludeEntryId } }
          : {}),
        ...(params.dateFrom || params.dateTo
          ? {
              date: {
                ...(params.dateFrom ? { gte: params.dateFrom } : {}),
                ...(params.dateTo ? { lte: params.dateTo } : {}),
              },
            }
          : {}),
        chapter: {
          ...(params.chapterId ? { id: params.chapterId } : {}),
          journal: {
            ownerId: userId,
            ...(params.journalId ? { id: params.journalId } : {}),
          },
        },
      },
    };
    const rows = await this.prisma.entryChunk.findMany({
      where,
      include: {
        entry: { include: { chapter: { include: { journal: true } } } },
      },
    });
    const wanted = (params.tags ?? []).map((t) => t.toLowerCase());
    if (wanted.length === 0) return rows;
    return rows.filter((row) =>
      parseTags(row.entry.tags).some((t) => wanted.includes(t.toLowerCase())),
    );
  }

  /** 混合检索：向量管「说法不同、意思一样」，关键词管「标识必须精确命中」 */
  async search(
    userId: string,
    params: SearchParams,
    embedOverride?: EmbeddingOverride,
  ) {
    const query = (params.query ?? '').trim();
    const topK = Math.min(Math.max(params.topK ?? 5, 1), 20);
    if (!query) return { mode: this.mode, query, total: 0, hits: [] };

    const rows = await this.loadChunks(userId, params);
    if (rows.length === 0)
      return { mode: this.mode, query, total: 0, hits: [] };

    const tokens = tokenize(query);
    const keyword = rows.map((row) => keywordScore(tokens, row));

    let mode: 'hybrid' | 'keyword' = 'keyword';
    let vectors: Array<number | null> = rows.map(() => null);
    if (this.embedding.enabledWith(embedOverride)) {
      try {
        // 旧片段可能还没有向量（例如首次用自带 Key 检索）：先补算并写回，避免每次都重复调用嵌入接口
        const missing = rows.filter((row) => !Array.isArray(row.embedding));
        if (missing.length > 0) {
          const fresh = await this.embedding.embed(
            missing.map((row) =>
              row.entry.title
                ? `${row.entry.title}｜${row.text}`
                : row.text,
            ),
            embedOverride,
          );
          for (let i = 0; i < missing.length; i++) {
            missing[i].embedding = fresh[i];
            await this.prisma.entryChunk
              .update({
                where: { id: missing[i].id },
                data: { embedding: fresh[i] },
              })
              .catch(() => undefined);
          }
        }
        const [q] = await this.embedding.embed([query], embedOverride);
        vectors = rows.map((row) => cosine(q, row.embedding));
        mode = 'hybrid';
      } catch (e) {
        this.logger.warn(`查询向量化失败，改用关键词检索：${describe(e)}`);
      }
    }

    const keywordMax = Math.max(...keyword, 0);
    const scored = rows
      .map((row, i) => {
        const kw = keywordMax > 0 ? keyword[i] / keywordMax : 0;
        const vec = vectors[i];
        const score =
          mode === 'hybrid' ? 0.6 * Math.max(0, vec ?? 0) + 0.4 * kw : kw;
        return { row, score, keywordScore: kw, vectorScore: vec };
      })
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score);

    const hits = scored.slice(0, topK).map((item) => ({
      chunkId: item.row.id,
      seq: item.row.seq,
      text: item.row.text,
      highlight: item.row.highlight,
      score: round(item.score),
      keywordScore: round(item.keywordScore),
      vectorScore: item.vectorScore === null ? null : round(item.vectorScore),
      ...brief(item.row.entry),
    }));
    return { mode, query, total: rows.length, hits };
  }

  private async assertEntry(
    userId: string,
    entryId: string,
  ): Promise<EntryRow> {
    const entry = await this.prisma.entry.findUnique({
      where: { id: entryId },
      include: { chapter: { include: { journal: true } } },
    });
    if (!entry || entry.chapter.journal.ownerId !== userId) {
      throw new NotFoundException('日记条目不存在');
    }
    return entry;
  }

  /** 第二跳：沿标签、日期或高亮批注找相关条目 */
  async related(userId: string, entryId: string, by: RelatedBy, limit = 5) {
    const base = await this.assertEntry(userId, entryId);
    const top = Math.min(Math.max(limit, 1), 20);

    if (by === 'highlight') {
      const chunks = await this.prisma.entryChunk.findMany({
        where: { entryId, highlight: { not: null } },
        orderBy: { seq: 'asc' },
        select: { highlight: true },
      });
      const passages = chunks
        .map((c) => c.highlight)
        .filter((h): h is string => Boolean(h));
      if (passages.length === 0) {
        return {
          by,
          base: brief(base),
          hits: [],
          note: '该条目没有高亮或批注，无从跳第二跳',
        };
      }
      const seen = new Set<string>();
      const hits: Array<
        ReturnType<typeof brief> & { via: string; text: string; score: number }
      > = [];
      let mode: 'hybrid' | 'keyword' = this.mode;
      for (const passage of passages) {
        const result = await this.search(userId, {
          query: passage,
          topK: top,
          excludeEntryId: entryId,
        });
        mode = result.mode;
        for (const hit of result.hits) {
          if (seen.has(hit.entryId)) continue;
          seen.add(hit.entryId);
          hits.push({ ...hit, via: passage });
        }
      }
      hits.sort((a, b) => b.score - a.score);
      return {
        by,
        base: brief(base),
        mode,
        passages,
        hits: hits.slice(0, top),
      };
    }

    const entries = await this.prisma.entry.findMany({
      where: {
        id: { not: entryId },
        chapter: { journal: { ownerId: userId } },
      },
      include: { chapter: { include: { journal: true } } },
      orderBy: { date: 'desc' },
    });

    if (by === 'tag') {
      const baseTags = parseTags(base.tags);
      const hits = entries
        .map((entry) => ({
          entry,
          shared: parseTags(entry.tags).filter((t) => baseTags.includes(t)),
        }))
        .filter((item) => item.shared.length > 0)
        .sort(
          (a, b) =>
            b.shared.length - a.shared.length ||
            b.entry.date.getTime() - a.entry.date.getTime(),
        )
        .slice(0, top)
        .map((item) => ({
          ...brief(item.entry),
          reason: `共用标签：${item.shared.join('、')}`,
        }));
      return { by, base: brief(base), hits };
    }

    const day = 24 * 60 * 60 * 1000;
    const hits = entries
      .map((entry) => ({
        entry,
        days: Math.round(
          Math.abs(entry.date.getTime() - base.date.getTime()) / day,
        ),
      }))
      .filter((item) => item.days <= DATE_WINDOW_DAYS)
      .sort((a, b) => a.days - b.days)
      .slice(0, top)
      .map((item) => ({
        ...brief(item.entry),
        reason: item.days === 0 ? '同一天' : `相隔 ${item.days} 天`,
      }));
    return { by, base: brief(base), windowDays: DATE_WINDOW_DAYS, hits };
  }

  /** 读整篇：正文转成纯文本，附带切好的片段 */
  async getEntry(userId: string, entryId: string) {
    const entry = await this.assertEntry(userId, entryId);
    const chunks = await this.prisma.entryChunk.findMany({
      where: { entryId },
      orderBy: { seq: 'asc' },
      select: { seq: true, text: true, highlight: true, embedding: true },
    });
    return {
      ...brief(entry),
      text: htmlToText(entry.content ?? ''),
      chunks: chunks.map((c) => ({
        seq: c.seq,
        text: c.text,
        highlight: c.highlight,
        embedded: Array.isArray(c.embedding),
      })),
    };
  }

  /** 书架结构：有哪些卷、哪些章、各有多少条目 */
  async listShelves(userId: string) {
    const journals = await this.prisma.journal.findMany({
      where: { ownerId: userId },
      orderBy: { sortOrder: 'asc' },
      include: {
        chapters: {
          orderBy: { sortOrder: 'asc' },
          include: { _count: { select: { entries: true } } },
        },
      },
    });
    return journals.map((journal) => ({
      journalId: journal.id,
      name: journal.name,
      description: journal.description,
      entryCount: journal.chapters.reduce(
        (sum, c) => sum + c._count.entries,
        0,
      ),
      chapters: journal.chapters.map((chapter) => ({
        chapterId: chapter.id,
        name: chapter.name,
        entryCount: chapter._count.entries,
      })),
    }));
  }
}
