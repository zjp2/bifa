import {
  BadGatewayException,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/** 调用方临时传入的对话配置（例如用户自带的 Key）；只对本次请求生效，不落库 */
export interface ChatOverride {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}

interface ChatOptions {
  baseUrl?: string;
  apiKey?: string;
  model?: string;
}

function pick(value?: string): string | undefined {
  const v = (value ?? '').trim();
  return v || undefined;
}

/**
 * 生成模型客户端：按 OpenAI 兼容的 /chat/completions 形状调用。
 * 优先用本次请求传入的配置（用户自带 Key），没有再用环境变量（与嵌入接口同一家）。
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
    this.baseUrl = pick(base)?.replace(/\/+$/, '');
    this.apiKey = pick(
      config.get<string>('CHAT_API_KEY') ||
        config.get<string>('EMBEDDING_API_KEY'),
    );
    this.model = pick(config.get<string>('CHAT_MODEL'));
  }

  get enabled(): boolean {
    return this.enabledWith();
  }

  /** 传入覆盖配置后，是否具备完整的地址 + Key + 模型 */
  enabledWith(override?: ChatOverride): boolean {
    const o = this.resolve(override);
    return Boolean(o.baseUrl && o.apiKey && o.model);
  }

  /** 发一轮对话，返回模型答复的正文 */
  async complete(
    messages: ChatMessage[],
    override?: ChatOverride,
  ): Promise<string> {
    const o = this.resolve(override);
    if (!o.baseUrl || !o.apiKey || !o.model) {
      throw new ServiceUnavailableException(
        '问答模型未配置：请在「问书架」右上角的「模型设置」里填入你自己的 API Key 与模型名（或由管理员在服务器 backend/.env 配置）',
      );
    }
    const res = await fetch(o.baseUrl + '/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer ' + o.apiKey,
      },
      body: JSON.stringify({
        model: o.model,
        messages,
        temperature: 0.2,
      }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!res.ok) {
      const detail = await res.text().catch(() => '');
      const hint =
        res.status === 401 || res.status === 403
          ? '（请检查「模型设置」里的 API Key 是否正确）'
          : res.status === 404
            ? '（请检查接口地址与模型名是否正确）'
            : '';
      throw new BadGatewayException(
        '模型接口返回 ' + res.status + hint + '：' + detail.slice(0, 160),
      );
    }
    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const answer = body.choices?.[0]?.message?.content?.trim();
    if (!answer) throw new BadGatewayException('模型接口没有返回内容');
    return answer;
  }

  private resolve(override?: ChatOverride): ChatOptions {
    const base = pick(override?.baseUrl) ?? this.baseUrl;
    return {
      baseUrl: base?.replace(/\/+$/, ''),
      apiKey: pick(override?.apiKey) ?? this.apiKey,
      model: pick(override?.model) ?? this.model,
    };
  }
}
