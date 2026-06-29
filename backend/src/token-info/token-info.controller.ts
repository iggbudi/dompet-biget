import { Body, Controller, HttpException, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { BitgetClient } from '../bitget/bitget.client.js';
import { ChainsService } from '../chains/chains.service.js';
import { TokenPricingService } from '../tokens/token-pricing.service.js';
import { TokenInfoRequestDto } from './dto/token-info-request.dto.js';

@Controller('token-info')
export class TokenInfoController {
  constructor(
    private readonly bitget: BitgetClient,
    private readonly chains: ChainsService,
    private readonly pricing: TokenPricingService,
  ) {}

  @Post()
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  async getTokenInfo(@Body() body: TokenInfoRequestDto) {
    try {
      if (!this.bitget.isConfigured()) {
        throw new HttpException(
          { error: 'API Bitget belum dikonfigurasi untuk data harga.' },
          HttpStatus.SERVICE_UNAVAILABLE,
        );
      }

      const { chain, tokens = [] } = body || {};

      if (!chain || !this.chains.getConfig(chain)) {
        throw new HttpException({ error: `Chain "${chain}" belum didukung.` }, HttpStatus.BAD_REQUEST);
      }

      if (!Array.isArray(tokens) || tokens.length === 0) {
        throw new HttpException({ error: 'Parameter tokens wajib berupa array.' }, HttpStatus.BAD_REQUEST);
      }

      if (tokens.length > 100) {
        throw new HttpException({ error: 'Maksimal 100 token per permintaan.' }, HttpStatus.BAD_REQUEST);
      }

      const priceMap = await this.pricing.getTokenPriceMap(chain, tokens);
      return { chain, prices: priceMap };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const status = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      if (status >= 500) {
        console.error('Token info error:', error);
      }
      throw new HttpException({ error: error.message || 'Gagal mengambil info token.' }, status);
    }
  }
}
