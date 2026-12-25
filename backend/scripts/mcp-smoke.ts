/**
 * MCP 冒烟验证：按协议走一遍 initialize → tools/list → tools/call，
 * 确认四个只读工具真的能查到东西，再确认没有令牌就进不来。
 *
 *   先起后端：npm run start:dev
 *   再跑：    $env:MCP_TOKEN='iw_mcp_…'; npm run mcp:smoke
 *
 * MCP_URL 默认 http://localhost:3001/mcp。
 */
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

const url = new URL(process.env.MCP_URL ?? 'http://localhost:3001/mcp');
const token = process.env.MCP_TOKEN;

if (!token) {
  console.error('缺少 MCP_TOKEN 环境变量');
  process.exit(1);
}

/** 工具结果里本脚本只用到这两样：文本块和出错标记 */
interface ToolResult {
  content?: Array<{ type: string; text?: string }>;
  isError?: boolean;
}

interface SearchHit {
  entryId: string;
  title: string | null;
  date: string;
  score: number;
  text: string;
  journal: { name: string };
  chapter: { name: string };
}

interface SearchResult {
  mode: string;
  total: number;
  hits: SearchHit[];
}

interface Shelf {
  name: string;
  entryCount: number;
  chapters: unknown[];
}

interface EntryDetail {
  title: string | null;
  text: string;
  chunks: unknown[];
}

interface RelatedResult {
  hits: Array<{ title: string | null; reason?: string }>;
  note?: string;
}

function textOf(result: ToolResult): string {
  const block = result.content?.find((b) => b.type === 'text');
  return block?.type === 'text' ? (block.text ?? '') : '';
}

function parse<T>(result: ToolResult, tool: string): T {
  if (result.isError) throw new Error(tool + ' 返回错误：' + textOf(result));
  return JSON.parse(textOf(result)) as T;
}

async function call(client: Client, name: string, args: Record<string, unknown>) {
  return (await client.callTool({ name, arguments: args })) as ToolResult;
}

/** 不带令牌、带错令牌都应该被挡在门外 */
async function probeAuth(authorization?: string): Promise<number> {
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json, text/event-stream',
      ...(authorization ? { Authorization: authorization } : {}),
    },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: {
        protocolVersion: '2025-06-18',
        capabilities: {},
        clientInfo: { name: 'inkwell-smoke', version: '0.1.0' },
      },
    }),
  });
  return res.status;
}

async function main() {
  const transport = new StreamableHTTPClientTransport(url, {
    requestInit: { headers: { Authorization: 'Bearer ' + token } },
  });
  const client = new Client({ name: 'inkwell-smoke', version: '0.1.0' });
  await client.connect(transport);

  const info = client.getServerVersion();
  console.log(
    '① initialize  ' +
      (info?.name ?? '?') +
      ' ' +
      (info?.version ?? '?') +
      '  协议 ' +
      transport.protocolVersion,
  );

  const { tools } = await client.listTools();
  console.log('② tools/list  ' + tools.map((t) => t.name).join('、'));
  for (const tool of tools) {
    const required = tool.inputSchema.required ?? [];
    const fields = Object.keys(tool.inputSchema.properties ?? {}).map((f) =>
      required.includes(f) ? f : f + '?',
    );
    console.log('   ' + tool.name + '(' + fields.join(', ') + ')');
  }

  console.log('③ tools/call');
  const shelves = parse<Shelf[]>(await call(client, 'list_shelves', {}), 'list_shelves');
  const chapters = shelves.reduce((sum, s) => sum + s.chapters.length, 0);
  const entries = shelves.reduce((sum, s) => sum + s.entryCount, 0);
  console.log(
    '   list_shelves → ' +
      shelves.length +
      ' 卷、' +
      chapters +
      ' 章、' +
      entries +
      ' 篇（' +
      shelves.map((s) => s.name + ' ' + s.entryCount).join('，') +
      '）',
  );

  let firstHit: SearchHit | null = null;
  for (const query of ['Prisma 怎么连接数据库', '春天夜里下雨', '张岱']) {
    const result = parse<SearchResult>(
      await call(client, 'search_entries', { query, topK: 3 }),
      'search_entries',
    );
    console.log(
      '   search_entries「' +
        query +
        '」→ ' +
        result.hits.length +
        ' 条（mode=' +
        result.mode +
        '）',
    );
    for (const hit of result.hits) {
      console.log(
        '      ' +
          hit.score.toFixed(3) +
          '  ' +
          (hit.title ?? '（无标题）') +
          ' · ' +
          hit.date +
          ' · ' +
          hit.journal.name +
          '/' +
          hit.chapter.name,
      );
      console.log('             ' + hit.text.slice(0, 40));
    }
    if (!firstHit && result.hits.length > 0) firstHit = result.hits[0];
  }
  if (!firstHit) throw new Error('检索一条都没命中，后面的步骤没法继续');

  const entry = parse<EntryDetail>(
    await call(client, 'get_entry', { entryId: firstHit.entryId }),
    'get_entry',
  );
  console.log(
    '   get_entry → 「' +
      (entry.title ?? '（无标题）') +
      '」全文 ' +
      entry.text.length +
      ' 字，切成 ' +
      entry.chunks.length +
      ' 段',
  );

  for (const by of ['tag', 'date', 'highlight'] as const) {
    const result = parse<RelatedResult>(
      await call(client, 'related_entries', { entryId: firstHit.entryId, by }),
      'related_entries',
    );
    const detail = result.hits
      .map((h) => (h.title ?? '（无标题）') + (h.reason ? '（' + h.reason + '）' : ''))
      .join('，');
    console.log(
      '   related_entries by=' +
        by +
        ' → ' +
        result.hits.length +
        ' 条' +
        (detail ? '：' + detail : '') +
        (result.note ? '（' + result.note + '）' : ''),
    );
  }

  await client.close();

  console.log('④ 鉴权');
  console.log('   不带令牌 → ' + (await probeAuth()));
  console.log('   错误令牌 → ' + (await probeAuth('Bearer iw_mcp_wrong')));
}

main().catch((e) => {
  console.error('❌ 冒烟验证失败：', e instanceof Error ? e.message : e);
  process.exit(1);
});
