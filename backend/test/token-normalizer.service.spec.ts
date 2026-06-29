import { describe, expect, it } from 'vitest';
import { ChainsService } from '../src/chains/chains.service.js';
import { BNB_USDT_CONTRACT } from '../src/tokens/bnb-tokens.js';
import { TokenNormalizerService } from '../src/tokens/token-normalizer.service.js';

describe('TokenNormalizerService', () => {
  const service = new TokenNormalizerService(new ChainsService());

  it('formats token balances for large and tiny values', () => {
    expect(service.formatTokenBalance('1234.123456789')).toBe('1,234.123457');
    expect(service.formatTokenBalance('0.000000123456')).toBe('0.00000012');
    expect(service.formatTokenBalance('not-a-number')).toBe('0');
  });

  it('uses known BNB token metadata instead of address-like API values', () => {
    const token = service.normalizeTokenMetadata({
      chain: 'bnb',
      item: {
        contract: BNB_USDT_CONTRACT,
        symbol: BNB_USDT_CONTRACT,
        name: BNB_USDT_CONTRACT,
        balance: '10',
        isNative: false,
      },
    });

    expect(token.symbol).toBe('USDT');
    expect(token.name).toBe('Tether USD');
    expect(token.balance).toBe('10');
  });

  it('falls back to native symbol when metadata is missing for native tokens', () => {
    const token = service.normalizeTokenMetadata({
      chain: 'trx',
      item: {
        contract: '',
        symbol: '',
        name: '',
        balance: '2.5',
        isNative: true,
      },
    });

    expect(token.symbol).toBe('TRX');
    expect(token.name).toBe('TRX');
  });
});
