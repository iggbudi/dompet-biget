import { Injectable } from '@nestjs/common';
import { BitgetClient } from '../bitget/bitget.client.js';
import { MemoryCacheService } from '../cache/memory-cache.service.js';

const CACHE_TTL_MS = 30_000;
const BATCH_SIZE = 100;

function tokenLookupKey(chain: string, contract = '') {
  return `${chain}:${contract || ''}`;
}

function chunkList<T>(list: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < list.length; i += size) {
    chunks.push(list.slice(i, i + size));
  }
  return chunks;
}

@Injectable()
export class TokenPricingService {
  constructor(
    private readonly bitget: BitgetClient,
    private readonly cache: MemoryCacheService,
  ) {}

  async getTokenPriceMap(chain: string, tokens: any[]) {
    if (!this.bitget.isConfigured() || !tokens?.length) {
      return {};
    }

    const uniqueTokens: Array<{ chain: string; contract: string }> = [];
    const seen = new Set<string>();

    for (const token of tokens) {
      const key = tokenLookupKey(chain, token.contract || '');
      if (seen.has(key)) continue;
      seen.add(key);
      uniqueTokens.push({
        chain,
        contract: token.contract || '',
      });
    }

    const cacheId = this.cache.key([
      'token-prices',
      chain,
      uniqueTokens.map((item) => item.contract).sort().join(','),
    ]);

    const cached = this.cache.get<Record<string, any>>(cacheId);
    if (cached) return cached;

    const priceMap: Record<string, any> = {};

    for (const batch of chunkList(uniqueTokens, BATCH_SIZE)) {
      try {
        const list = await this.bitget.fetchBatchTokenInfo(batch);
        for (const item of list) {
          const key = tokenLookupKey(item.chain || chain, item.contract || '');
          priceMap[key] = {
            symbol: item.symbol,
            name: item.name,
            price: Number(item.price) || null,
            icon: item.icon || null,
            decimals: item.decimals,
          };
        }
      } catch (error) {
        console.warn('Gagal mengambil batch token info:', error.message);
      }
    }

    this.cache.set(cacheId, priceMap, CACHE_TTL_MS);
    return priceMap;
  }

  applyTokenPricing(tokens: any[], chain: string, priceMap: Record<string, any>) {
    let pricedCount = 0;

    const enriched = tokens.map((token) => {
      const key = tokenLookupKey(chain, token.contract || '');
      const fallbackKey = token.isNative ? tokenLookupKey(chain, '') : null;
      const info = priceMap[key] || (fallbackKey ? priceMap[fallbackKey] : null);
      const priceUsd = info?.price ?? null;
      const balance = parseFloat(token.rawBalance || token.balance) || 0;
      const valueUsd = priceUsd != null ? balance * priceUsd : null;

      if (priceUsd != null) pricedCount += 1;

      return {
        ...token,
        name: info?.name || token.name,
        icon: info?.icon || token.icon || null,
        priceUsd,
        valueUsd,
      };
    });

    const totalUsd = enriched.reduce((sum, token) => sum + (token.valueUsd || 0), 0);

    return {
      tokens: enriched,
      totalUsd: pricedCount > 0 ? totalUsd : null,
      pricingAvailable: pricedCount > 0,
    };
  }

  async enrichBalanceResult(result: any) {
    if (!result?.tokens?.length) {
      return {
        ...result,
        totalUsd: null,
        pricingAvailable: false,
      };
    }

    const priceMap = await this.getTokenPriceMap(result.chain, result.tokens);
    const pricing = this.applyTokenPricing(result.tokens, result.chain, priceMap);

    return {
      ...result,
      tokens: pricing.tokens,
      totalUsd: pricing.totalUsd,
      pricingAvailable: pricing.pricingAvailable,
    };
  }
}
