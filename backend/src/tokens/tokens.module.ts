import { Global, Module } from '@nestjs/common';
import { TokenNormalizerService } from './token-normalizer.service.js';
import { TokenPricingService } from './token-pricing.service.js';

@Global()
@Module({
  providers: [TokenNormalizerService, TokenPricingService],
  exports: [TokenNormalizerService, TokenPricingService],
})
export class TokensModule {}
