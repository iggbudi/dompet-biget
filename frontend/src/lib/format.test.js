import { describe, it, expect } from 'vitest';
import { formatUsd, shortenContract, formatPrice } from './format';

describe('formatUsd', () => {
  it('formats number as USD', () => {
    expect(formatUsd(1234.56)).toBe('$1,234.56');
  });
  it('returns — for null', () => {
    expect(formatUsd(null)).toBe('—');
  });
  it('returns — for NaN', () => {
    expect(formatUsd(NaN)).toBe('—');
  });
});

describe('shortenContract', () => {
  it('shortens long contract', () => {
    expect(shortenContract('0x1234567890abcdef1234567890abcdef12345678')).toBe('0x1234...5678');
  });
  it('returns short contract as-is', () => {
    expect(shortenContract('0x1234')).toBe('0x1234');
  });
  it('handles empty', () => {
    expect(shortenContract('')).toBe('');
  });
});

describe('formatPrice', () => {
  it('formats price >= 1', () => {
    const result = formatPrice(1234.56);
    expect(result).toContain('1,234');
  });
  it('returns — for null', () => {
    expect(formatPrice(null)).toBe('—');
  });
});
