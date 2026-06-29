import { describe, expect, it, vi } from 'vitest';
import { MemoryCacheService } from '../src/cache/memory-cache.service.js';

describe('MemoryCacheService', () => {
  it('builds cache keys by skipping falsy optional parts', () => {
    const cache = new MemoryCacheService();

    expect(cache.key(['balance', 'bnb', null, '0xabc', undefined, false])).toBe('balance:bnb:0xabc');
  });

  it('returns cached values before ttl and null after expiry', () => {
    const cache = new MemoryCacheService();

    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-29T00:00:00.000Z'));

    cache.set('key', { ok: true }, 1_000);
    expect(cache.get('key')).toEqual({ ok: true });

    vi.advanceTimersByTime(1_001);
    expect(cache.get('key')).toBeNull();

    vi.useRealTimers();
  });
});
