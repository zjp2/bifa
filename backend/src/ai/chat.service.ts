import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * 生成模型客户端：按 OpenAI 兼容的 /chat/completions 形状调用。
 * 地址和密钥默认沿用嵌入接口那套（同一家），模型名用 CHAT_MODEL 单独指定。
 */
@Injectable()
export class ChatService {
  private readonly baseUrl?: string;
  private readonly apiKey?: string;
  private readonly model?: string;

  constructor(config: ConfigService) {
    const base =
      config.get<string>('CHAT_BASE_URL') ||
      config.get<string>('EMBEDDING_BASE_URL');
    this.baseUrl = base?.replace(/\/+$/, '');
    this.apiKey =
      config.get<string>('CHAT_API_KEY') ||
      config.get<string>('EMBEDDING_API_KEY');
    this.model = config.get<string>('CHAT_MODEL');
  }

  get enabled(): boolean {
    return Boolean(this.baseUrl && this.apiKey && this.model);
  }

  /** 发一轮对话，返回模型答复的正文 */
  async complete(messages: ChatMessage[]): Promise<string> {
    if (!this.enabled) {
      throw new ServiceUnavailableException(
        '问答模型未配置：请在 backend/.env 里设置 CHAT_MODEL，并填好 API 密钥',
      );
    }
    const res = await fetch(this.baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + this.apiKey,
      },
      body: JSON.stringify({
        model: this.model,
        messages,
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      throw new Error(
        '问答模型返回 ' + res.status + '：' + detail.slice(0, 200),
      );
    }
    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const answer = body.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new Error('问答模型没有返回内容');
    return answer;
  }
}
