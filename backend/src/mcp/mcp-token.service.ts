import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { generateMcpToken, hashMcpToken, MCP_TOKEN_PREFIX } from './token';

/** 一枚令牌对应的身份：只能读这一个用户的书架 */
export interface McpIdentity {
  tokenId: string;
  userId: string;
  name: string;
}

/**
 * MCP 访问令牌：只读、独立于登录会话、可撤销。
 * 明文只在签发时返回一次，库里只留哈希。
 */
@Injectable()
export class McpTokenService {
  constructor(private readonly prisma: PrismaService) {}

  /** 签发令牌 */
  async issue(userId: string, name: string) {
    const token = generateMcpToken();
    const row = await this.prisma.mcpToken.create({
      data: { userId, name, tokenHash: hashMcpToken(token) },
    });
    return { id: row.id, name: row.name, token };
  }

  /** 校验令牌：不存在或已撤销都算无效；顺便记下最近使用时间 */
  async verify(raw: string | undefined): Promise<McpIdentity | null> {
    if (!raw || !raw.startsWith(MCP_TOKEN_PREFIX)) return null;
    const row = await this.prisma.mcpToken.findUnique({
      where: { tokenHash: hashMcpToken(raw) },
    });
    if (!row || row.revokedAt) return null;
    await this.prisma.mcpToken.update({
      where: { id: row.id },
      data: { lastUsedAt: new Date() },
    });
    return { tokenId: row.id, userId: row.userId, name: row.name };
  }

  /** 列出某个用户的令牌（只有元信息，没有明文） */
  async list(userId: string) {
    return this.prisma.mcpToken.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        createdAt: true,
        lastUsedAt: true,
        revokedAt: true,
      },
    });
  }

  /** 撤销令牌：撤销后下一次请求就失效 */
  async revoke(userId: string, id: string): Promise<boolean> {
    const row = await this.prisma.mcpToken.findFirst({ where: { id, userId } });
    if (!row) return false;
    await this.prisma.mcpToken.update({
      where: { id },
      data: { revokedAt: row.revokedAt ?? new Date() },
    });
    return true;
  }
}
