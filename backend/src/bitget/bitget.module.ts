import { Global, Module } from '@nestjs/common';
import { BitgetClient } from './bitget.client.js';
import { BitgetSignService } from './bitget-sign.service.js';

@Global()
@Module({
  providers: [BitgetClient, BitgetSignService],
  exports: [BitgetClient, BitgetSignService],
})
export class BitgetModule {}
