import { Injectable } from '@nestjs/common';
import { ChainsService } from '../chains/chains.service.js';
import { getKnownBnbToken } from './bnb-tokens.js';
import { getKnownTrxToken } from './trx-tokens.js';

const EVM_ADDRESS = /^0x[a-fA-F0-9]{40}$/i;
const TRON_ADDRESS = /^T[1-9A-HJ-NP-Za-km-z]{32,33}$/;

@Injectable()
export class TokenNormalizerService {
  constructor(private readonly chains: ChainsService) {}

  looksLikeAddress(value: unknown): boolean {
    if (!value || typeof value !== 'string') return false;
    const trimmed = value.trim();
    return EVM_ADDRESS.test(trimmed) || TRON_ADDRESS.test(trimmed);
  }

  formatTokenBalance(value: unknown): string {
    const num = parseFloat(String(value));
    if (!Number.isFinite(num)) return '0';
    if (num === 0) return '0';
    if (num >= 1) {
      return num.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 6,
      });
    }
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 8,
    });
  }

  normalizeTokenMetadata({ item, chain }: { item: any; chain: string }) {
    const contract = (item.contract || '').trim();
    const known =
      chain === 'bnb'
        ? getKnownBnbToken(contract)
        : chain === 'trx'
          ? getKnownTrxToken(contract)
          : null;

    let symbol = (item.symbol || '').trim();
    let name = (item.name || '').trim();

    if (known) {
      symbol = known.symbol;
      name = known.name;
    } else if (!symbol || this.looksLikeAddress(symbol) || symbol.toLowerCase() === contract.toLowerCase()) {
      symbol = contract ? `${contract.slice(0, 6)}...${contract.slice(-4)}` : this.chains.getNativeSymbol(chain);
    }

    if (!name || this.looksLikeAddress(name) || name === contract) {
      name = symbol;
    }

    return {
      symbol,
      name,
      contract,
      balance: this.formatTokenBalance(item.balance || '0'),
      rawBalance: item.balance || '0',
      isNative: item.isNative,
      updateTime: item.update_time,
    };
  }
}
