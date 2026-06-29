import { Injectable } from '@nestjs/common';
import { BitgetSignService } from './bitget-sign.service.js';

type BitgetPayload = {
  code?: number;
  status?: number;
  errno?: number;
  message?: string;
  errmsg?: string;
  data?: any;
};

@Injectable()
export class BitgetClient {
  private readonly baseUrl = process.env.BITGET_BASE_URL || 'https://bopenapi.bgwapi.io';

  constructor(private readonly signer: BitgetSignService) {}

  isConfigured(): boolean {
    return Boolean(process.env.BITGET_API_KEY && process.env.BITGET_API_SECRET);
  }

  async request(apiPath: string, bodyObj: Record<string, unknown> = {}): Promise<BitgetPayload> {
    const apiKey = process.env.BITGET_API_KEY;
    const apiSecret = process.env.BITGET_API_SECRET;

    if (!apiKey || !apiSecret) {
      throw new Error('BITGET_API_KEY dan BITGET_API_SECRET belum dikonfigurasi.');
    }

    const body = JSON.stringify(bodyObj);
    const timestamp = String(Date.now());
    const signature = this.signer.getSignature(apiPath, body, apiKey, apiSecret, timestamp);

    const response = await fetch(`${this.baseUrl}${apiPath}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'x-api-timestamp': timestamp,
        'x-api-signature': signature,
      },
      body,
    });

    const payload = (await response.json().catch(() => ({}))) as BitgetPayload;

    if (!response.ok) {
      const message = payload.message || payload.errmsg || `Bitget API HTTP ${response.status}`;
      const error = new Error(message) as Error & { status?: number };
      error.status = response.status;
      throw error;
    }

    if (payload.code !== 0 && payload.status !== 0 && payload.errno !== 0) {
      const message = payload.message || payload.errmsg || 'Bitget API mengembalikan error';
      const error = new Error(message) as Error & { status?: number };
      error.status = 400;
      throw error;
    }

    return payload;
  }

  async fetchBalancesV3({
    chain,
    address,
    contracts = [],
  }: {
    chain: string;
    address: string;
    contracts?: string[];
  }) {
    const apiPath = '/bgw-pro/wallet/v1/account/balancesV3';
    const payload = await this.request(apiPath, { chain, address, contract: contracts });
    return payload.data || {};
  }

  async fetchBatchTokenInfo(list: Array<{ chain: string; contract: string }>) {
    const apiPath = '/bgw-pro/market/v3/coin/batchGetBaseInfo';
    const payload = await this.request(apiPath, { list });
    return payload?.data?.list || [];
  }
}
