import { createHash, randomBytes } from 'node:crypto';

/** 令牌明文前缀：一眼能认出是 MCP 令牌，也不会和登录用的 JWT 混用 */
export const MCP_TOKEN_PREFIX = 'iw_mcp_';

/** 生成一枚新的访问令牌（32 字节随机数） */
export function generateMcpToken(): string {
  return MCP_TOKEN_PREFIX + randomBytes(32).toString('base64url');
}

/** 库里只存哈希：明文不进数据库，数据库泄漏也还原不出明文 */
export function hashMcpToken(raw: string): string {
  return createHash('sha256').update(raw).digest('hex');
}

/** 从 Authorization 头里取出 Bearer 令牌 */
export function readBearer(header: string | undefined): string | undefined {
  const match = /^Bearer\s+(.+)$/i.exec(header?.trim() ?? '');
  return match?.[1];
}
