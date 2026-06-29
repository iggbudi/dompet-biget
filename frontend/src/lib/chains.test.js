import { describe, it, expect } from 'vitest';
import { CHAINS, getChainConfig } from './chains';

describe('CHAINS', () => {
  it('has bnb and trx', () => {
    const ids = CHAINS.map(c => c.id);
    expect(ids).toContain('bnb');
    expect(ids).toContain('trx');
  });
});

describe('getChainConfig', () => {
  it('returns bnb config', () => {
    const config = getChainConfig('bnb');
    expect(config.id).toBe('bnb');
    expect(config.nativeSymbol).toBe('BNB');
  });
  it('returns trx config', () => {
    const config = getChainConfig('trx');
    expect(config.id).toBe('trx');
    expect(config.nativeSymbol).toBe('TRX');
  });
  it('defaults to bnb for unknown', () => {
    const config = getChainConfig('unknown');
    expect(config.id).toBe('bnb');
  });
});
