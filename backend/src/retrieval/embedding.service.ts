import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

/** 单次请求最多送多少段文本：百炼 text-embedding-v4 单次上限 10 条 */
const DEFAULT_BATCH = 10;

/**
 * 嵌入接口客户端：按 OpenAI 兼容的 /embeddings 形状调用，
 * 地址、模型名和密钥都从环境变量读；没配齐就视为未启用，检索退回纯关键词。
 */
@Injectable()
export class EmbeddingService {
  private readonly baseUrl?: string;
  private readonly apiKey?: string;
  private readonly model?: string;
  private readonly batch: number;

  constructor(config: ConfigService) {
    this.baseUrl = config
      .get<string>('EMBEDDING_BASE_URL')
      ?.replace(/\/+$/, '');
    this.apiKey = config.get<string>('EMBEDDING_API_KEY');
    this.model = config.get<string>('EMBEDDING_MODEL');
    const size = Number(config.get<string>('EMBEDDING_BATCH') ?? DEFAULT_BATCH);
    this.batch = Number.isInteger(size) && size > 0 ? size : DEFAULT_BATCH;
  }

  get enabled(): boolean {
    return Boolean(this.baseUrl && this.apiKey && this.model);
  }

  /** 批量把文本算成向量：按服务商单次条数上限分批送，返回顺序与入参一致 */
  async embed(texts: string[]): Promise<number[][]> {
    if (!this.enabled) throw new Error('嵌入接口未配置');
    const vectors: number[][] = [];
    for (let i = 0; i < texts.length; i += this.batch) {
      const part = await this.request(texts.slice(i, i + this.batch));
      vectors.push(...part);
    }
    return vectors;
  }

  private async request(texts: string[]): Promise<number[][]> {
    if (texts.length === 0) return [];
    const res = await fetch(this.baseUrl + '/embeddings', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + this.apiKey,
      },
      body: JSON.stringify({ model: this.model, input: texts }),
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
