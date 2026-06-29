import { Injectable } from '@nestjs/common';
import { BitgetClient } from '../bitget/bitget.client.js';
import { MemoryCacheService } from '../cache/memory-cache.service.js';
import { ChainsService } from '../chains/chains.service.js';
import { RpcFallbackService } from '../rpc/rpc-fallback.service.js';
import { BNB_PRIORITY_TOKENS } from '../tokens/bnb-tokens.js';
import { TokenNormalizerService } from '../tokens/token-normalizer.service.js';
import { TokenPricingService } from '../tokens/token-pricing.service.js';
import { AddressValidatorService } from '../validation/address-validator.service.js';

const NATIVE_CONTRACT_KEYS = new Set([
  '',
  '0x0000000000000000000000000000000000000000',
  '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
]);

const NATIVE_SYMBOLS: Record<string, string> = {
  bnb: 'BNB',
  trx: 'TRX',
};

@Injectable()
export class BalanceService {
  constructor(
    private readonly bitget: BitgetClient,
    private readonly cache: MemoryCacheService,
    private readonly chains: ChainsService,
    private readonly rpc: RpcFallbackService,
    private readonly normalizer: TokenNormalizerService,
    private readonly pricing: TokenPricingService,
    private readonly validator: AddressValidatorService,
  ) {}

  private isNativeToken(item: any, chain: string): boolean {
    const contract = (item.contract || '').toLowerCase();
    const symbol = (item.symbol || '').toUpperCase();
    const nativeSymbol = NATIVE_SYMBOLS[chain];

    return (
      NATIVE_CONTRACT_KEYS.has(contract) ||
      symbol === nativeSymbol ||
      (!contract && chain === 'trx')
    );
  }

  private parseBitgetBalances(data: Record<string, any>, chain: string, address: string) {
    const entries = Object.values(data || {});
    const nativeSymbol = this.chains.getNativeSymbol(chain);

    const tokens = entries
      .map((item) =>
        this.normalizer.normalizeTokenMetadata({
          item: {
            ...item,
            isNative: this.isNativeToken(item, chain),
          },
          chain,
        }),
      )
      .filter((token) => token.isNative || parseFloat(token.rawBalance || token.balance) > 0)
      .sort((a, b) => {
        if (a.isNative) return -1;
        if (b.isNative) return 1;
        return parseFloat(b.balance) - parseFloat(a.balance);
      });

    const nativeToken =
      tokens.find((token) => token.isNative) ||
      tokens.find((token) => token.symbol?.toUpperCase() === nativeSymbol) ||
      {
        symbol: nativeSymbol,
        name: nativeSymbol,
        contract: '',
        balance: '0',
        rawBalance: '0',
        isNative: true,
        updateTime: undefined,
      };

    if (!tokens.some((token) => token.isNative)) {
      tokens.unshift(nativeToken);
    }

    return {
      source: 'bitget',
      chain,
      chainLabel: this.chains.getChainLabel(chain),
      address,
      nativeSymbol,
      nativeBalance: nativeToken.balance || '0',
      tokens,
      updatedAt: new Date().toISOString(),
    };
  }

  private async fetchBitgetBalances(chain: string, address: string) {
    const data = await this.bitget.fetchBalancesV3({ chain, address });

    if (chain !== 'bnb') {
      return data;
    }

    const contractsToCheck = BNB_PRIORITY_TOKENS.map((token) => token.contract).filter((contract) => {
      const existing = Object.entries(data).find(
        ([key, item]: [string, any]) =>
          key.toLowerCase() === contract.toLowerCase() ||
          (item.contract || '').toLowerCase() === contract.toLowerCase(),
      );
      return !existing;
    });

    if (contractsToCheck.length === 0) {
      return data;
    }

    try {
      const extra = await this.bitget.fetchBalancesV3({
        chain,
        address,
        contracts: contractsToCheck,
      });
      return { ...data, ...extra };
    } catch (error) {
      console.warn('Gagal mengambil token prioritas BNB:', error.message);
      return data;
    }
  }

  async resolveBalance(chain = 'bnb', address: string) {
    const validation = this.validator.validateBalanceRequest({ chain, address });
    if (!validation.ok) {
      const error = new Error(validation.error) as Error & { status?: number };
      error.status = 400;
      throw error;
    }

    const { normalizedAddress } = validation;
    const cacheId = this.cache.key(['balance', chain, normalizedAddress.toLowerCase()]);
    const cached = this.cache.get(cacheId);
    if (cached) return cached;

    let result: any;

    if (this.bitget.isConfigured()) {
      try {
        const data = await this.fetchBitgetBalances(chain, normalizedAddress);
        result = this.parseBitgetBalances(data, chain, normalizedAddress);
      } catch (bitgetError) {
        if (bitgetError.status === 429) {
          const error = new Error('Terlalu banyak permintaan ke Bitget API. Coba lagi dalam beberapa detik.') as Error & {
            status?: number;
          };
          error.status = 429;
          throw error;
        }
        console.warn(`Bitget API gagal untuk ${chain}, fallback ke RPC:`, bitgetError.message);
      }
    }

    if (!result) {
      try {
        const fallback = await this.rpc.fetchRpcFallback(chain, normalizedAddress);
        result = {
          ...fallback,
          chainLabel: this.chains.getChainLabel(chain),
        };
      } catch (rpcError) {
        if (!this.bitget.isConfigured()) {
          const error = new Error(
            chain === 'trx'
              ? 'API Bitget belum dikonfigurasi dan fallback TronGrid gagal. Periksa alamat atau coba lagi.'
              : 'API Bitget belum dikonfigurasi. Tambahkan BITGET_API_KEY dan BITGET_API_SECRET di backend/.env untuk multi-token.',
          ) as Error & { status?: number };
          error.status = 503;
          throw error;
        }
        throw rpcError;
      }
    }

    result = await this.pricing.enrichBalanceResult(result);
    this.cache.set(cacheId, result);
    return result;
  }
}
