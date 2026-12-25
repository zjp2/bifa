import { Injectable, Logger, ServiceUnavailableException } from '@nestjs/common';
import type { AskHistory, Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RetrievalService } from '../retrieval/retrieval.service';
import { ChatService } from './chat.service';
import { AskDto } from './dto/ask.dto';

const SYSTEM_PROMPT = [
  '你是「墨笺」书架里的私人阅读助手，只能依据下面给出的日记片段回答用户的问题。',
  '规则：',
  '1. 只使用片段里出现的信息，不要编造片段里没有的事；片段不够回答时，直接说「书架里没有记到这件事」，并说明还缺什么。',
  '2. 引用片段时在句末标注编号，如 [1]；可以同时引用多段。',
  '3. 用中文回答：先给结论，再补充片段里的细节（哪一卷、哪一天）。',
].join('\n');

/** 每人最多保留的历史条数，超出后自动清掉最旧的 */
const HISTORY_KEEP = 200;

function pick(value?: string): string | undefined {
  const v = (value ?? '').trim();
  return v || undefined;
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly retrieval: RetrievalService,
    private readonly chat: ChatService,
  ) {}

  /** 先检索、再让模型基于片段作答；引用随答案一起返回，并落一条历史记录 */
  async ask(userId: string, dto: AskDto) {
    // 用户自带的模型配置（随本次请求传入）优先；没带就用服务器 .env 里的默认配置
    const apiKey = pick(dto.apiKey);
    const baseUrl = pick(dto.baseUrl);
    const chatOverride = apiKey
      ? { baseUrl, apiKey, model: pick(dto.chatModel) }
      : undefined;
    if (!this.chat.enabledWith(chatOverride)) {
      throw new ServiceUnavailableException(
        '问答模型未配置：请在「问书架」右上角的「模型设置」里填入你自己的 API Key 与模型名（或由管理员在服务器 backend/.env 配置）',
      );
    }

    const embeddingModel = pick(dto.embeddingModel);
    const embedOverride =
      apiKey && embeddingModel
        ? { baseUrl, apiKey, model: embeddingModel }
        : undefined;

    const found = await this.retrieval.search(
      userId,
      {
        query: dto.question,
        journalId: dto.journalId,
        chapterId: dto.chapterId,
        topK: dto.topK ?? 5,
      },
      embedOverride,
    );

    const citations = found.hits.map((hit, i) => ({
      index: i + 1,
      entryId: hit.entryId,
      title: hit.title,
      date: hit.date,
      journal: hit.journal.name,
      chapter: hit.chapter.name,
      score: hit.score,
      text: hit.text,
    }));

    let answer: string;
    if (citations.length === 0) {
      answer =
        '书架里没有找到和这个问题相关的日记，可以换个说法或放宽范围再试。';
    } else {
      const context = citations
        .map((c) => {
          const head =
            '[' +
            c.index +
            ']《' +
            (c.title ?? '无标题') +
            '》｜' +
            c.date +
            '｜' +
            c.journal +
            '/' +
            c.chapter;
          return head + '\n' + c.text;
        })
        .join('\n\n');

      answer = await this.chat.complete([
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'user',
          content:
            '问题：' +
            dto.question +
            '\n\n书架里检索到的片段（按相关度排序）：\n' +
            context,
        },
      ], chatOverride);
    }

    const result = { answer, citations, mode: found.mode };
    const saved = await this.record(userId, dto.question, result);
    return { ...result, id: saved?.id, createdAt: saved?.createdAt };
  }

  /** 历史问答，按时间倒序 */
  async history(userId: string, limit = 30) {
    const rows = await this.prisma.askHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: limit,
    });
    return rows.map((row) => this.serialize(row));
  }

  /** 删除自己的一条历史记录；不存在时 deleted 为 0 */
  async removeHistory(userId: string, id: string) {
    const { count } = await this.prisma.askHistory.deleteMany({
      where: { id, userId },
    });
    return { id, deleted: count };
  }

  /** 清空自己的全部历史记录 */
  async clearHistory(userId: string) {
    const { count } = await this.prisma.askHistory.deleteMany({
      where: { userId },
    });
    return { deleted: count };
  }

  /** 落库一条问答；失败只记日志，不影响本次回答 */
  private async record(
    userId: string,
    question: string,
    result: { answer: string; citations: unknown[]; mode: string },
  ) {
    try {
      const row = await this.prisma.askHistory.create({
        data: {
          userId,
          question,
          answer: result.answer,
          citations: result.citations as Prisma.InputJsonValue,
          mode: result.mode,
        },
      });
      await this.prune(userId);
      return { id: row.id, createdAt: row.createdAt.toISOString() };
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      this.logger.warn(`问书架历史记录写入失败：${reason}`);
      return null;
    }
  }

  /** 只保留最新的 HISTORY_KEEP 条，更旧的删掉 */
  private async prune(userId: string) {
    const keep = await this.prisma.askHistory.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take: HISTORY_KEEP,
      select: { createdAt: true },
    });
    if (keep.length < HISTORY_KEEP) return;
    const oldest = keep[keep.length - 1].createdAt;
    await this.prisma.askHistory.deleteMany({
      where: { userId, createdAt: { lt: oldest } },
    });
  }

  private serialize(row: AskHistory) {
    return {
      id: row.id,
      question: row.question,
      answer: row.answer,
      citations: Array.isArray(row.citations) ? row.citations : [],
      mode: row.mode,
      createdAt: row.createdAt.toISOString(),
    };
  }
}
