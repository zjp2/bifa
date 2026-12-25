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
}
