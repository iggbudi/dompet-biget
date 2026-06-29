import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { BalanceModule } from './balance/balance.module.js';
import { BitgetModule } from './bitget/bitget.module.js';
import { CacheModule } from './cache/cache.module.js';
import { ChainsModule } from './chains/chains.module.js';
import { ConfigModule } from './config/config.module.js';
import { RpcModule } from './rpc/rpc.module.js';
import { HistoryModule } from './history/history.module.js';
import { TokenInfoModule } from './token-info/token-info.module.js';
import { TokensModule } from './tokens/tokens.module.js';
import { ValidationModule } from './validation/validation.module.js';

@Module({
  imports: [
    ThrottlerModule.forRoot({
      errorMessage: 'Terlalu banyak permintaan. Coba lagi nanti.',
      throttlers: [
        {
          name: 'default',
          ttl: 60_000,
          limit: 120,
        },
      ],
    }),
    CacheModule,
    ChainsModule,
    ValidationModule,
    BitgetModule,
    RpcModule,
    TokensModule,
    BalanceModule,
    TokenInfoModule,
    HistoryModule,
    ConfigModule,
  ],
  controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
