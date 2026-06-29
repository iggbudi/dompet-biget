import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { describe, expect, it } from 'vitest';
import { BalanceRequestDto } from '../src/balance/dto/balance-request.dto.js';
import { TokenInfoRequestDto } from '../src/token-info/dto/token-info-request.dto.js';

describe('request DTO validation', () => {
  it('requires balance address', async () => {
    const dto = plainToInstance(BalanceRequestDto, { chain: 'bnb' });
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });

    expect(errors[0]?.property).toBe('address');
    expect(errors[0]?.constraints?.isNotEmpty).toBe('Parameter address wajib diisi.');
  });

  it('rejects unsupported balance chain before service logic', async () => {
    const dto = plainToInstance(BalanceRequestDto, {
      chain: 'eth',
      address: '0x0000000000000000000000000000000000000000',
    });
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });

    expect(errors[0]?.constraints?.isIn).toBe('Chain "eth" belum didukung.');
  });

  it('rejects non-whitelisted request fields', async () => {
    const dto = plainToInstance(BalanceRequestDto, {
      chain: 'bnb',
      address: '0x0000000000000000000000000000000000000000',
      extra: 'not allowed',
    });
    const errors = await validate(dto, { whitelist: true, forbidNonWhitelisted: true });

    expect(errors[0]?.property).toBe('extra');
    expect(errors[0]?.constraints?.whitelistValidation).toBe('property extra should not exist');
  });

  it('requires token-info tokens array and caps it at 100', async () => {
    const missingTokens = plainToInstance(TokenInfoRequestDto, { chain: 'bnb' });
    const missingErrors = await validate(missingTokens);

    expect(missingErrors[0]?.property).toBe('tokens');
    expect(Object.values(missingErrors[0]?.constraints || {})).toContain(
      'Parameter tokens wajib berupa array.',
    );

    const tooManyTokens = plainToInstance(TokenInfoRequestDto, {
      chain: 'bnb',
      tokens: Array.from({ length: 101 }, () => ({})),
    });
    const tooManyErrors = await validate(tooManyTokens);

    expect(tooManyErrors[0]?.constraints?.arrayMaxSize).toBe('Maksimal 100 token per permintaan.');
  });
});
