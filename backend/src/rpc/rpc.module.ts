import { Global, Module } from '@nestjs/common';
import { RpcFallbackService } from './rpc-fallback.service.js';

@Global()
@Module({
  providers: [RpcFallbackService],
  exports: [RpcFallbackService],
})
export class RpcModule {}
