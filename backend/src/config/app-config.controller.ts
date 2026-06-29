import { Controller, Get } from '@nestjs/common';
import { BitgetClient } from '../bitget/bitget.client.js';

@Controller('config')
export class AppConfigController {
  constructor(private readonly bitget: BitgetClient) {}

  @Get()
  getConfig() {
    return {
      walletConnectProjectId: process.env.WALLETCONNECT_PROJECT_ID || '',
      autoRefreshSeconds: Number(process.env.AUTO_REFRESH_SECONDS) || 60,
      bitgetConfigured: this.bitget.isConfigured(),
    };
  }
}
