import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CurrentUser } from '../common/current-user.decorator';
import type { AuthUser } from '../auth/jwt.strategy';
import { AiService } from './ai.service';
import { AskDto } from './dto/ask.dto';
import { HistoryQueryDto } from './dto/history-query.dto';

/** 应用内问答入口：先检索、再回答，只读当前登录用户自己的书架 */
@UseGuards(JwtAuthGuard)
@Controller('ai')
export class AiController {
  constructor(private readonly ai: AiService) {}

  @Post('ask')
  ask(@CurrentUser() user: AuthUser, @Body() dto: AskDto) {
    return this.ai.ask(user.id, dto);
  }

  /** 问书架历史记录（按时间倒序） */
  @Get('history')
  history(@CurrentUser() user: AuthUser, @Query() query: HistoryQueryDto) {
    return this.ai.history(user.id, query.limit);
  }

  /** 清空自己的全部历史记录 */
  @Delete('history')
  clearHistory(@CurrentUser() user: AuthUser) {
    return this.ai.clearHistory(user.id);
  }

  /** 删除自己的一条历史记录 */
  @Delete('history/:id')
  removeHistory(@CurrentUser() user: AuthUser, @Param('id') id: string) {
    return this.ai.removeHistory(user.id, id);
  }
}
