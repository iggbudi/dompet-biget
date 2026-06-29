import { Module } from '@nestjs/common';
import { CacheModule } from '../cache/cache.module.js';
import { ChainsModule } from '../chains/chains.module.js';
import { HistoryController } from './history.controller.js';
import { HistoryService } from './history.service.js';

@Module({
  imports: [CacheModule, ChainsModule],
  controllers: [HistoryController],
  providers: [HistoryService],
  exports: [HistoryService],
})
export class HistoryModule {}
