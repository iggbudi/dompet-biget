import { Injectable } from '@nestjs/common';
import { BNB_USDT_CONTRACT } from '../tokens/bnb-tokens.js';
import { TokenNormalizerService } from '../tokens/token-normalizer.service.js';

const BSC_RPC_URL = process.env.BSC_RPC_URL || 'https://bsc-dataseed.binance.org';
const TRONGRID_URL = process.env.TRONGRID_URL || 'https://api.trongrid.io';

@Injectable()
export class RpcFallbackService {
  constructor(private readonly normalizer: TokenNormalizerService) {}

  private async bscRpcCall(method: string, params: unknown[]) {
    const response = await fetch(BSC_RPC_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method,
        params,
      }),
    });

    if (!response.ok) {
      throw new Error(`RPC error: HTTP ${response.status}`);
    }

    const data = await response.json();
    if (data.error) {
      throw new Error(data.error.message || 'RPC request failed');
    }

    return data.result;
  }

  private async fetchBep20Balance(tokenContract: string, walletAddress: string, decimals = 18) {
    const methodId = '0x70a08231';
    const paddedAddress = walletAddress.toLowerCase().replace('0x', '').padStart(64, '0');
    const data = methodId + paddedAddress;

    const result = await this.bscRpcCall('eth_call', [
      {
        to: tokenContract,
        data,
      },
      'latest',
    ]);

    const raw = BigInt(result || '0x0');
    const divisor = 10 ** decimals;
    return Number(raw) / divisor;
  }

  async fetchBnbNativeBalance(address: string) {
    const balanceHex = await this.bscRpcCall('eth_getBalance', [address, 'latest']);
    const wei = BigInt(balanceHex);
    const bnb = Number(wei) / 1e18;
    const formatted = this.normalizer.formatTokenBalance(bnb);

    const tokens = [
      {
        symbol: 'BNB',
        name: 'BNB',
        contract: '',
        balance: formatted,
        rawBalance: String(bnb),
        isNative: true,
      },
    ];

    try {
      const usdtBalance = await this.fetchBep20Balance(BNB_USDT_CONTRACT, address, 18);
      if (usdtBalance > 0) {
        tokens.push({
          symbol: 'USDT',
          name: 'Tether USD',
          contract: BNB_USDT_CONTRACT,
          balance: this.normalizer.formatTokenBalance(usdtBalance),
          rawBalance: String(usdtBalance),
          isNative: false,
        });
      }
    } catch (error) {
      console.warn('Gagal mengambil saldo USDT via RPC BSC:', error.message);
    }

    return {
      source: 'rpc-bsc',
      chain: 'bnb',
      address,
      nativeSymbol: 'BNB',
      nativeBalance: formatted,
      tokens,
      updatedAt: new Date().toISOString(),
    };
  }

  async fetchTrxNativeBalance(address: string) {
    const response = await fetch(`${TRONGRID_URL}/v1/accounts/${encodeURIComponent(address)}`);

    if (!response.ok) {
      throw new Error(`TronGrid error: HTTP ${response.status}`);
    }

    const payload = await response.json();
    const account = payload?.data?.[0];
    const balanceSun = account?.balance ?? 0;
    const trx = Number(balanceSun) / 1e6;
    const formatted = this.formatBalance(trx);

    return this.buildNativeResult({
      chain: 'trx',
      address,
      nativeSymbol: 'TRX',
      nativeBalance: formatted,
      source: 'rpc-tron',
    });
  }

  async fetchRpcFallback(chain: string, address: string) {
    if (chain === 'bnb') return this.fetchBnbNativeBalance(address);
    if (chain === 'trx') return this.fetchTrxNativeBalance(address);
    throw new Error(`Fallback RPC untuk chain "${chain}" belum tersedia.`);
  }

  private buildNativeResult({
    chain,
    address,
    nativeSymbol,
    nativeBalance,
    source,
  }: {
    chain: string;
    address: string;
    nativeSymbol: string;
    nativeBalance: string;
    source: string;
  }) {
    return {
      source,
      chain,
      address,
      nativeSymbol,
      nativeBalance,
      tokens: [
        {
          symbol: nativeSymbol,
          name: nativeSymbol,
          contract: '',
          balance: nativeBalance,
          isNative: true,
        },
      ],
      updatedAt: new Date().toISOString(),
    };
  }

  private formatBalance(value: number): string {
    if (!Number.isFinite(value)) return '0';
    return value.toFixed(8).replace(/\.?0+$/, '') || '0';
  }
}
