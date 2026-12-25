import { Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthUser } from '../auth/jwt.strategy';
import { RetrievalService } from './retrieval.service';
import { SearchQueryDto } from './dto/search-query.dto';

/** 检索模块的 HTTP 入口：调试检索效果，以及配好嵌入后补建索引 */
@UseGuards(JwtAuthGuard)
@Controller('retrieval')
export class RetrievalController {
  constructor(private readonly retrieval: RetrievalService) {}

  @Get('search')
  search(@CurrentUser() user: AuthUser, @Query() dto: SearchQueryDto) {
    return this.retrieval.search(user.id, {
      query: dto.q,
      journalId: dto.journalId,
      chapterId: dto.chapterId,
      dateFrom: dto.from ? new Date(dto.from) : undefined,
      dateTo: dto.to ? new Date(dto.to) : undefined,
      tags: dto.tags
        ? dto.tags
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean)
        : undefined,
      topK: dto.topK,
    });
  }

  @Post('reindex')
  reindex(@CurrentUser() user: AuthUser) {
    return this.retrieval.reindexUser(user.id);
  }
}
