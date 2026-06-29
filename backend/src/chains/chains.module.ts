import { Global, Module } from '@nestjs/common';
import { ChainsService } from './chains.service.js';

@Global()
@Module({
  providers: [ChainsService],
  exports: [ChainsService],
})
export class ChainsModule {}
