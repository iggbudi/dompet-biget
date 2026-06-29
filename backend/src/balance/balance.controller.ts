import { Body, Controller, Get, HttpException, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { ChainsService } from '../chains/chains.service.js';
import { BitgetClient } from '../bitget/bitget.client.js';
import { BalanceService } from './balance.service.js';
import { BalanceRequestDto } from './dto/balance-request.dto.js';

@Controller('balance')
export class BalanceController {
  constructor(
    private readonly balanceService: BalanceService,
    private readonly chains: ChainsService,
    private readonly bitget: BitgetClient,
  ) {}

  @Post()
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  async getBalance(@Body() body: BalanceRequestDto) {
    try {
      const { chain = 'bnb', address } = body || {};

      if (!address) {
        throw new HttpException({ error: 'Parameter address wajib diisi.' }, HttpStatus.BAD_REQUEST);
      }

      return await this.balanceService.resolveBalance(chain, address);
    } catch (error) {
      if (error instanceof HttpException) throw error;
      const status = error.status || HttpStatus.INTERNAL_SERVER_ERROR;
      if (status >= 500) {
        console.error('Balance error:', error);
      }
      throw new HttpException({ error: error.message || 'Gagal mengambil saldo.' }, status);
    }
  }

  @Get('health')
  health() {
    return {
      ok: true,
      bitgetConfigured: this.bitget.isConfigured(),
      supportedChains: this.chains.supportedChains().map((chain) => ({
        id: chain.id,
        label: chain.label,
        nativeSymbol: chain.nativeSymbol,
      })),
    };
  }
}
