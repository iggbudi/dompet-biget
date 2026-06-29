import { Injectable } from '@nestjs/common';
import { MemoryCacheService } from '../cache/memory-cache.service.js';
import { ChainsService } from '../chains/chains.service.js';

const CACHE_TTL_MS = 60_000;

type TxRecord = {
  hash: string;
  from: string;
  to: string;
  value: string;
  symbol: string;
  timestamp: number;
  status: string;
  type: 'send' | 'receive' | 'unknown';
};

@Injectable()
export class HistoryService {
  constructor(
    private readonly cache: MemoryCacheService,
    private readonly chains: ChainsService,
  ) {}

  async fetchHistory(chain: string, address: string, limit = 10): Promise<TxRecord[]> {
    const cacheId = this.cache.key(['history', chain, address.toLowerCase(), String(limit)]);
    const cached = this.cache.get<TxRecord[]>(cacheId);
    if (cached) return cached;

    let transactions: TxRecord[] = [];

    if (chain === 'bnb') {
      transactions = await this.fetchBscHistory(address, limit);
    } else if (chain === 'trx') {
      transactions = await this.fetchTronHistory(address, limit);
    }

    this.cache.set(cacheId, transactions, CACHE_TTL_MS);
    return transactions;
  }

  private async fetchBscHistory(address: string, limit: number): Promise<TxRecord[]> {
    try {
      const url = `https://api.etherscan.io/v2/api?chainid=56&module=account&action=txlist&address=${address}&startblock=0&endblock=99999999&page=1&offset=${limit}&sort=desc&apikey=YourApiKeyToken`;
      const response = await fetch(url);
      const data = await response.json();

      if (data.status !== '1' || !Array.isArray(data.result)) {
        return [];
      }

      return data.result.slice(0, limit).map((tx: any) => ({
        hash: tx.hash,
        from: tx.from,
        to: tx.to,
        value: (parseInt(tx.value, 10) / 1e18).toFixed(6),
        symbol: 'BNB',
        timestamp: parseInt(tx.timeStamp, 10) * 1000,
        status: tx.isError === '0' ? 'success' : 'failed',
        type: tx.from.toLowerCase() === address.toLowerCase() ? 'send' : 'receive',
      }));
    } catch {
      return [];
    }
  }

  private async fetchTronHistory(address: string, limit: number): Promise<TxRecord[]> {
    try {
      const url = `https://api.trongrid.io/v1/accounts/${address}/transactions?limit=${limit}&order_by=block_timestamp,desc`;
      const response = await fetch(url);
      const data = await response.json();

      if (!data.data || !Array.isArray(data.data)) {
        return [];
      }

      return data.data.slice(0, limit).map((tx: any) => {
        const contract = tx.raw_data?.contract?.[0];
        const value = contract?.parameter?.value?.amount || 0;
        const from = contract?.parameter?.value?.owner_address || '';
        const to = contract?.parameter?.value?.to_address || '';

        return {
          hash: tx.txID,
          from: this.tronHexToBase58(from),
          to: this.tronHexToBase58(to),
          value: (value / 1e6).toFixed(6),
          symbol: 'TRX',
          timestamp: tx.block_timestamp || 0,
          status: tx.ret?.[0]?.contractRet === 'SUCCESS' ? 'success' : 'failed',
          type: this.tronHexToBase58(from).toLowerCase() === address.toLowerCase() ? 'send' : 'receive',
        };
      });
    } catch {
      return [];
    }
  }

  private tronHexToBase58(hex: string): string {
    if (!hex || hex.length < 40) return hex;
    // Simple fallback — return hex as-is for now
    // In production, use tronweb.address.fromHex()
    return hex;
  }
}
