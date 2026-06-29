import { describe, expect, it, vi } from 'vitest';
import { MemoryCacheService } from '../src/cache/memory-cache.service.js';
import { TokenPricingService } from '../src/tokens/token-pricing.service.js';

function createService() {
  const bitget = {
    isConfigured: vi.fn(() => true),
    fetchBatchTokenInfo: vi.fn(async () => [
      {
        chain: 'bnb',
        contract: '',
        symbol: 'BNB',
        name: 'BNB',
        price: '600',
        icon: 'bnb.png',
        decimals: 18,
      },
      {
        chain: 'bnb',
        contract: '0xToken',
        symbol: 'MOCK',
        name: 'Mock Token',
        price: '2',
        icon: null,
        decimals: 18,
      },
    ]),
  };

  return {
    bitget,
    service: new TokenPricingService(bitget as any, new MemoryCacheService()),
  };
}

describe('TokenPricingService', () => {
  it('applies token pricing and portfolio total', () => {
    const { service } = createService();
    const pricing = service.applyTokenPricing(
      [
        { symbol: 'BNB', contract: '', rawBalance: '1.5', balance: '1.5', isNative: true },
        { symbol: 'MOCK', contract: '0xToken', rawBalance: '10', balance: '10', isNative: false },
      ],
      'bnb',
      {
        'bnb:': { price: 600, name: 'BNB', icon: 'bnb.png' },
        'bnb:0xToken': { price: 2, name: 'Mock Token' },
      },
    );

    expect(pricing.pricingAvailable).toBe(true);
    expect(pricing.totalUsd).toBe(920);
    expect(pricing.tokens[0].valueUsd).toBe(900);
    expect(pricing.tokens[1].valueUsd).toBe(20);
  });

  it('deduplicates token price lookup and caches the result', async () => {
    const { bitget, service } = createService();

    const tokens = [
      { contract: '', isNative: true },
      { contract: '0xToken', isNative: false },
      { contract: '0xToken', isNative: false },
    ];

    const first = await service.getTokenPriceMap('bnb', tokens);
    const second = await service.getTokenPriceMap('bnb', tokens);

    expect(bitget.fetchBatchTokenInfo).toHaveBeenCalledTimes(1);
    expect(bitget.fetchBatchTokenInfo).toHaveBeenCalledWith([
      { chain: 'bnb', contract: '' },
      { chain: 'bnb', contract: '0xToken' },
    ]);
    expect(second).toEqual(first);
    expect(first['bnb:'].price).toBe(600);
    expect(first['bnb:0xToken'].price).toBe(2);
  });

  it('returns no pricing when Bitget is not configured', async () => {
    const { bitget, service } = createService();
    bitget.isConfigured.mockReturnValue(false);

    await expect(service.getTokenPriceMap('bnb', [{ contract: '' }])).resolves.toEqual({});
    expect(bitget.fetchBatchTokenInfo).not.toHaveBeenCalled();
  });
});
