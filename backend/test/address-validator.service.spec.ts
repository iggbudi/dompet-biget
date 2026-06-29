import { describe, expect, it } from 'vitest';
import { ChainsService } from '../src/chains/chains.service.js';
import { AddressValidatorService } from '../src/validation/address-validator.service.js';

describe('AddressValidatorService', () => {
  const service = new AddressValidatorService(new ChainsService());

  it('validates and normalizes BNB/EVM addresses', () => {
    const result = service.validateBalanceRequest({
      chain: 'bnb',
      address: ' 0x0000000000000000000000000000000000000000 ',
    });

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.normalizedAddress).toBe('0x0000000000000000000000000000000000000000');
      expect(result.chainConfig.nativeSymbol).toBe('BNB');
    }
  });

  it('validates Tron base58-style addresses', () => {
    expect(service.isValidTronAddress('TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t')).toBe(true);
  });

  it('rejects unsupported chains', () => {
    const result = service.validateBalanceRequest({
      chain: 'eth',
      address: '0x0000000000000000000000000000000000000000',
    });

    expect(result).toEqual({ ok: false, error: 'Chain "eth" belum didukung.' });
  });

  it('returns chain-specific address format errors', () => {
    const result = service.validateBalanceRequest({ chain: 'trx', address: '0xbad' });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toContain('Alamat tidak valid untuk Tron');
    }
  });
});
