/**
 * MCP 访问令牌：签发 / 列出 / 撤销。
 * 令牌只能读某一个用户的书架；明文只在签发时显示一次，库里只留哈希。
 *
 *   npm run mcp:token -- issue demo@inkwell.com "本机验证"
 *   npm run mcp:token -- list demo@inkwell.com
 *   npm run mcp:token -- revoke <令牌 id>
 */
import 'dotenv/config';
import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import * as path from 'node:path';
import { generateMcpToken, hashMcpToken } from '../src/mcp/token';

/** 与 PrismaService 一致的数据库地址解析（file: URL → 绝对路径） */
function resolveDbUrl(): string {
  const rawUrl = process.env.DATABASE_URL ?? 'file:./dev.db';
  if (!rawUrl.startsWith('file:')) return rawUrl;
  const rel = rawUrl.slice('file:'.length);
  return 'file:' + (path.isAbsolute(rel) ? rel : path.resolve(process.cwd(), rel));
}

const prisma = new PrismaClient({
  adapter: new PrismaBetterSqlite3({ url: resolveDbUrl() }),
});

function usage(): never {
  console.error('用法：');
  console.error('  npm run mcp:token -- issue <邮箱> [名称]');
  console.error('  npm run mcp:token -- list <邮箱>');
  console.error('  npm run mcp:token -- revoke <令牌 id>');
  process.exit(1);
}

async function main() {
  const [command, first, second] = process.argv.slice(2);
  if (!command) usage();

  if (command === 'issue') {
    if (!first) usage();
    const user = await prisma.user.findUnique({ where: { email: first } });
    if (!user) throw new Error('没有这个用户：' + first);
    const name = second ?? '未命名';
    const token = generateMcpToken();
    const row = await prisma.mcpToken.create({
      data: { userId: user.id, name, tokenHash: hashMcpToken(token) },
    });
    console.log('已签发：id ' + row.id + '，名称「' + name + '」，用户 ' + first);
    console.log('明文只显示这一次，请立刻收好：');
    console.log(token);
    return;
  }

  if (command === 'list') {
    if (!first) usage();
    const user = await prisma.user.findUnique({ where: { email: first } });
    if (!user) throw new Error('没有这个用户：' + first);
    const rows = await prisma.mcpToken.findMany({
      where: { userId: user.id },
      orderBy: { createdAt: 'desc' },
      select: { id: true, name: true, createdAt: true, lastUsedAt: true, revokedAt: true },
    });
    if (rows.length === 0) {
      console.log('还没有签发过令牌');
      return;
    }
    for (const row of rows) {
      const state = row.revokedAt ? '已撤销' : '有效';
      const used = row.lastUsedAt ? row.lastUsedAt.toISOString() : '从未使用';
      console.log(row.id + '  ' + state + '  「' + row.name + '」  最近使用：' + used);
    }
    return;
  }

  if (command === 'revoke') {
    if (!first) usage();
    const row = await prisma.mcpToken.findUnique({ where: { id: first } });
    if (!row) throw new Error('没有这枚令牌：' + first);
    await prisma.mcpToken.update({
      where: { id: first },
      data: { revokedAt: row.revokedAt ?? new Date() },
    });
    console.log('已撤销：' + first);
    return;
  }

  usage();
}

main()
  .catch((e) => {
    console.error('❌ 失败：', e instanceof Error ? e.message : e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
