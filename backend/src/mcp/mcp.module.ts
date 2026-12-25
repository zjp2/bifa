import { Module } from '@nestjs/common';
import { RetrievalModule } from '../retrieval/retrieval.module';
import { McpController } from './mcp.controller';
import { McpTokenService } from './mcp-token.service';

@Module({
  imports: [RetrievalModule],
  controllers: [McpController],
  providers: [McpTokenService],
  exports: [McpTokenService],
})
export class McpModule {}
