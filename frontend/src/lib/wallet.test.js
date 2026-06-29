import { describe, it, expect } from 'vitest';
import { isValidEvmAddress, isValidTronAddress, isValidAddressForChain, shortenAddress } from './wallet';

describe('isValidEvmAddress', () => {
  it('accepts valid 0x address', () => {
    expect(isValidEvmAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe(true);
  });
  it('rejects too short', () => {
    expect(isValidEvmAddress('0x1234')).toBe(false);
  });
  it('rejects no 0x prefix', () => {
    expect(isValidEvmAddress('1234567890abcdef1234567890abcdef12345678')).toBe(false);
  });
  it('rejects empty', () => {
    expect(isValidEvmAddress('')).toBe(false);
  });
});

describe('isValidTronAddress', () => {
  it('accepts valid T address', () => {
    expect(isValidTronAddress('TNPeeaaMD7fA2aDF7DF3p7GosR7bEvzo1z')).toBe(true);
  });
  it('rejects 0x address', () => {
    expect(isValidTronAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe(false);
  });
  it('rejects too short', () => {
    expect(isValidTronAddress('T123')).toBe(false);
  });
});

describe('isValidAddressForChain', () => {
  it('validates EVM for bnb', () => {
    expect(isValidAddressForChain('bnb', '0x1234567890abcdef1234567890abcdef12345678')).toBe(true);
  });
  it('validates Tron for trx', () => {
    expect(isValidAddressForChain('trx', 'TNPeeaaMD7fA2aDF7DF3p7GosR7bEvzo1z')).toBe(true);
  });
});

describe('shortenAddress', () => {
  it('shortens long address', () => {
    expect(shortenAddress('0x1234567890abcdef1234567890abcdef12345678')).toBe('0x1234...5678');
  });
  it('returns short address as-is', () => {
    expect(shortenAddress('0x1234')).toBe('0x1234');
  });
  it('handles empty', () => {
    expect(shortenAddress('')).toBe('');
  });
  it('handles null', () => {
    expect(shortenAddress(null)).toBe('');
  });
});
