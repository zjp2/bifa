import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
import { Type } from 'class-transformer';

/** 应用内问答的入参；全局校验管道会拒绝未声明的字段 */
export class AskDto {
  @IsString()
  @MinLength(1)
  @MaxLength(500)
  question: string;

  @IsOptional()
  @IsString()
  journalId?: string;

  @IsOptional()
  @IsString()
  chapterId?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(10)
  topK?: number;

  // —— 下面四项是「用户自带模型配置」：仅随本次请求使用，不落库、不写日志 ——
  /** OpenAI 兼容接口地址，如 https://dashscope.aliyuncs.com/compatible-mode/v1 */
  @IsOptional()
  @IsString()
  @MaxLength(300)
  baseUrl?: string;

  /** 用户自己的 API Key */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  apiKey?: string;

  /** 对话模型名，如 qwen-plus */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  chatModel?: string;

  /** 向量模型名，如 text-embedding-v4；留空则不做语义检索 */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  embeddingModel?: string;
}
