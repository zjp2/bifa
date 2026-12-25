import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** 单次请求最多送多少段文本：百炼 text-embedding-v4 单次上限 10 条 */
const DEFAULT_BATCH = 10;

/** 调用方临时传入的嵌入配置（例如用户自带的 Key）；只对本次请求生效，不落库 */
export interface EmbeddingOverride {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}

interface EmbeddingOptions {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}

function pick(value?: string): string | undefined {
  const v = (value ?? '').trim();
  return v || undefined;
}

/**
 * 嵌入接口客户端：按 OpenAI 兼容的 /embeddings 形状调用。
 * 优先用本次请求传入的配置（用户自带 Key），没有再用环境变量；都没配齐就视为未启用，检索退回纯关键词。
 */
@Injectable()
export class EmbeddingService {
  private readonly baseUrl?: string;
  private readonly apiKey?: string;
  private readonly model?: string;
  private readonly batch: number;

  constructor(config: ConfigService) {
    this.baseUrl = pick(config.get<string>('EMBEDDING_BASE_URL'))?.replace(
      /\/+$/,
      '',
    );
    this.apiKey = pick(config.get<string>('EMBEDDING_API_KEY'));
    this.model = pick(config.get<string>('EMBEDDING_MODEL'));
    const size = Number(config.get<string>('EMBEDDING_BATCH') ?? DEFAULT_BATCH);
    this.batch = Number.isInteger(size) && size > 0 ? size : DEFAULT_BATCH;
  }

  get enabled(): boolean {
    return this.enabledWith();
  }

  /** 传入覆盖配置后，是否具备完整的地址 + Key + 模型 */
  enabledWith(override?: EmbeddingOverride): boolean {
    const o = this.resolve(override);
    return Boolean(o.baseUrl && o.apiKey && o.model);
  }

  /** 批量把文本算成向量：按服务商单次条数上限分批送，返回顺序与入参一致 */
  async embed(
    texts: string[],
    override?: EmbeddingOverride,
  ): Promise<number[][]> {
    const o = this.resolve(override);
    if (!o.baseUrl || !o.apiKey || !o.model) throw new Error('嵌入接口未配置');
    const vectors: number[][] = [];
    for (let i = 0; i < texts.length; i += this.batch) {
      const part = await this.request(texts.slice(i, i + this.batch), {
        baseUrl: o.baseUrl,
        apiKey: o.apiKey,
        model: o.model,
      });
      vectors.push(...part);
    }
    return vectors;
  }

  private resolve(override?: EmbeddingOverride): EmbeddingOptions {
    const base = pick(override?.baseUrl) ?? this.baseUrl;
    return {
      baseUrl: base?.replace(/\/+$/, ''),
      apiKey: pick(override?.apiKey) ?? this.apiKey,
      model: pick(override?.model) ?? this.model,
    };
  }

  private async request(
    texts: string[],
    o: Required<EmbeddingOptions>,
  ): Promise<number[][]> {
    if (texts.length === 0) return [];
    const res = await fetch(o.baseUrl + '/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + o.apiKey,
      },
      body: JSON.stringify({ model: o.model, input: texts }),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(
        '嵌入接口返回 ' + res.status + '：' + detail.slice(0, 200),
      );
    }
    const body = (await res.json()) as {
      data?: Array<{ index?: number; embedding?: number[] }>;
    };
    const items = body.data ?? [];
    if (
      items.length !== texts.length ||
      items.some((i) => !Array.isArray(i.embedding))
    ) {
      throw new Error(
        '嵌入接口返回的向量数量不对：期望 ' +
          texts.length +
          '，实际 ' +
          items.length,
      );
    }
    return [...items]
      .sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
      .map((i) => i.embedding as number[]);
  }
}
