import { Module } from '@nestjs/common';
import { RetrievalModule } from '../retrieval/retrieval.module';
import { AiController } from './ai.controller';
import { AiService } from './ai.service';
import { ChatService } from './chat.service';

@Module({
  imports: [RetrievalModule],
  controllers: [AiController],
  providers: [AiService, ChatService],
})
export class AiModule {}
