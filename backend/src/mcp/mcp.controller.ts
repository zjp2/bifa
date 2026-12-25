import {
  Controller,
  Delete,
  Get,
  Logger,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { RetrievalService } from '../retrieval/retrieval.service';
import { McpTokenService } from './mcp-token.service';
import { createBookshelfServer } from './mcp-tools';
import { readBearer } from './token';

/**
 * MCP 入口（Streamable HTTP）。每个请求各建一个 server 和 transport，不保存会话：
 * 令牌每次请求都重新校验，工具只读，状态全在库里。
 *
 * 默认只接受本机（回环地址）来的请求。真要对外提供，先把站点换成 HTTPS，
 * 再设 MCP_ALLOW_REMOTE=true。
 */
@Controller('mcp')
export class McpController {
  private readonly logger = new Logger(McpController.name);

  constructor(
    private readonly tokens: McpTokenService,
    private readonly retrieval: RetrievalService,
  ) {}

  @Post()
  async post(@Req() req: Request, @Res() res: Response): Promise<void> {
    const identity = await this.authenticate(req, res);
    if (!identity) return;

    const server = createBookshelfServer(this.retrieval, identity.userId);
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined, // 无状态：不发会话号，也不保存会话
      enableJsonResponse: true,
    });
    res.on('close', () => {
      void transport.close();
      void server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (e) {
      const reason = e instanceof Error ? e.message : String(e);
      this.logger.error('MCP 请求处理失败：' + reason);
      if (!res.headersSent) this.rpcError(res, 500, -32603, '服务器内部错误');
    }
  }

  /** 无状态模式不提供独立的 SSE 监听流 */
  @Get()
  async get(@Req() req: Request, @Res() res: Response): Promise<void> {
    const identity = await this.authenticate(req, res);
    if (!identity) return;
    this.rpcError(res, 405, -32000, '本服务不提供 SSE 监听流');
  }

  /** 无状态模式没有会话可结束 */
  @Delete()
  async remove(@Req() req: Request, @Res() res: Response): Promise<void> {
    const identity = await this.authenticate(req, res);
    if (!identity) return;
    this.rpcError(res, 405, -32000, '本服务不维护会话');
  }

  private async authenticate(req: Request, res: Response) {
    if (!this.isLocal(req)) {
      this.rpcError(res, 403, -32000, 'MCP 只接受本机请求');
      return null;
    }
    const identity = await this.tokens.verify(
      readBearer(req.headers.authorization),
    );
    if (!identity) {
      res.setHeader('WWW-Authenticate', 'Bearer realm="inkwell"');
      this.rpcError(res, 401, -32001, 'MCP 令牌无效或已撤销');
      return null;
    }
    return identity;
  }

  private isLocal(req: Request): boolean {
    if (process.env.MCP_ALLOW_REMOTE === 'true') return true;
    const address = req.socket.remoteAddress ?? '';
    return (
      address === '127.0.0.1' ||
      address === '::1' ||
      address === '::ffff:127.0.0.1'
    );
  }

  private rpcError(
    res: Response,
    status: number,
    code: number,
    message: string,
  ): void {
    res
      .status(status)
      .json({ jsonrpc: '2.0', error: { code, message }, id: null });
  }
}
