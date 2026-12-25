import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { RetrievalService } from '../retrieval/retrieval.service';

/** 四个工具都是只读：书架上的内容不允许经 MCP 改动 */
const READ_ONLY = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

const DAY = /^\d{4}-\d{2}-\d{2}$/;

function ok(value: unknown) {
  return {
    content: [{ type: 'text' as const, text: JSON.stringify(value, null, 2) }],
  };
}

function failed(error: unknown) {
  const message = error instanceof Error ? error.message : String(error);
  return { isError: true, content: [{ type: 'text' as const, text: message }] };
}

/** 工具出错时把原因作为工具结果交回去，让模型自己改参数重试 */
async function run(work: () => Promise<unknown>) {
  try {
    return ok(await work());
  } catch (e) {
    return failed(e);
  }
}

/** 把 YYYY-MM-DD 换成时间；结束日期取当天最后一刻 */
function parseDay(
  value: string | undefined,
  endOfDay = false,
): Date | undefined {
  if (!value) return undefined;
  const time = endOfDay ? '23:59:59.999' : '00:00:00.000';
  return new Date(value + 'T' + time + 'Z');
}

/**
 * 为一次请求建一个 MCP server，工具都绑在令牌对应的那个用户上。
 * 工具只负责把参数翻译成检索调用，查什么、查几轮由模型决定。
 */
export function createBookshelfServer(
  retrieval: RetrievalService,
  userId: string,
): McpServer {
  const server = new McpServer({ name: 'inkwell-bookshelf', version: '0.1.0' });

  server.registerTool(
    'search_entries',
    {
      title: '检索书架',
      description:
        '在书架里找出与问题相关的日记片段。先检索再回答：把用户的问法原样传进来，或改写成一句完整的话，不要只传零散关键词。' +
        '返回按相关度排序的片段，每条带出处（entryId、标题、日期、所在卷与章）。命中后再用 get_entry 读全文，或用 related_entries 跳第二跳。',
      inputSchema: {
        query: z.string().min(1).max(200).describe('要检索的问题或一句话描述'),
        journalId: z
          .string()
          .optional()
          .describe('只查某一卷，填 list_shelves 返回的 journalId'),
        chapterId: z
          .string()
          .optional()
          .describe('只查某一章，填 list_shelves 返回的 chapterId'),
        dateFrom: z
          .string()
          .regex(DAY, '日期请写成 YYYY-MM-DD')
          .optional()
          .describe('起始日期 YYYY-MM-DD'),
        dateTo: z
          .string()
          .regex(DAY, '日期请写成 YYYY-MM-DD')
          .optional()
          .describe('结束日期 YYYY-MM-DD'),
        tags: z
          .array(z.string())
          .optional()
          .describe('按标签过滤，命中任一标签即可'),
        topK: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe('返回片段数，默认 5'),
      },
      annotations: READ_ONLY,
    },
    (args) =>
      run(() =>
        retrieval.search(userId, {
          query: args.query,
          journalId: args.journalId,
          chapterId: args.chapterId,
          dateFrom: parseDay(args.dateFrom),
          dateTo: parseDay(args.dateTo, true),
          tags: args.tags,
          topK: args.topK,
        }),
      ),
  );

  server.registerTool(
    'get_entry',
    {
      title: '读整篇条目',
      description:
        '读一篇条目的全文（已转成纯文本）以及它切好的片段。检索命中某个片段后，用它把上下文补全；引用时带上标题和日期。',
      inputSchema: {
        entryId: z.string().describe('条目 ID，来自检索结果'),
      },
      annotations: READ_ONLY,
    },
    (args) => run(() => retrieval.getEntry(userId, args.entryId)),
  );

  server.registerTool(
    'list_shelves',
    {
      title: '看书架结构',
      description:
        '列出书架上有哪些卷、每卷有哪些章、各有多少篇条目。不确定日记放在哪一卷时，先用它了解全貌。',
      inputSchema: {},
      annotations: READ_ONLY,
    },
    () => run(() => retrieval.listShelves(userId)),
  );

  server.registerTool(
    'related_entries',
    {
      title: '跳第二跳',
      description:
        '从一篇条目出发找相关的其他条目。by=tag：共用标签的；by=date：前后 7 天内写的；' +
        'by=highlight：拿这篇里被高亮或批注的句子去检索别的条目。回答「这件事后来呢」「和哪篇有关」时用它。',
      inputSchema: {
        entryId: z.string().describe('出发的那篇条目 ID'),
        by: z
          .enum(['tag', 'date', 'highlight'])
          .describe('按什么关联：标签、日期，还是高亮批注'),
        limit: z
          .number()
          .int()
          .min(1)
          .max(20)
          .optional()
          .describe('返回条数，默认 5'),
      },
      annotations: READ_ONLY,
    },
    (args) =>
      run(() => retrieval.related(userId, args.entryId, args.by, args.limit)),
  );

  return server;
}
