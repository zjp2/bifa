import { Module } from '@nestjs/common';
import { EmbeddingService } from './embedding.service';
import { RetrievalService } from './retrieval.service';
import { RetrievalController } from './retrieval.controller';

@Module({
  controllers: [RetrievalController],
  providers: [EmbeddingService, RetrievalService],
  exports: [RetrievalService, EmbeddingService],
})
export class RetrievalModule {}
