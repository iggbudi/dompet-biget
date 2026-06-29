import { Body, Controller, HttpException, HttpStatus, Post } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { HistoryService } from './history.service.js';

@Controller('history')
export class HistoryController {
  constructor(private readonly historyService: HistoryService) {}

  @Post()
  @Throttle({ default: { ttl: 60_000, limit: 30 } })
  async getHistory(@Body() body: { chain?: string; address?: string; limit?: number }) {
    try {
      const { chain = 'bnb', address, limit = 10 } = body || {};

      if (!address) {
        throw new HttpException({ error: 'Parameter address wajib diisi.' }, HttpStatus.BAD_REQUEST);
      }

      const transactions = await this.historyService.fetchHistory(chain, address, Math.min(limit, 20));
      return { transactions };
    } catch (error) {
      if (error instanceof HttpException) throw error;
      throw new HttpException({ error: error.message || 'Gagal mengambil riwayat.' }, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
