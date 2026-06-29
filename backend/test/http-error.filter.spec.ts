import { ArgumentsHost, BadRequestException, HttpException, HttpStatus } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { HttpErrorFilter } from '../src/common/http-error.filter.js';

function createHost() {
  const json = vi.fn();
  const status = vi.fn(() => ({ json }));
  const host = {
    switchToHttp: () => ({
      getResponse: () => ({ status }),
    }),
  } as unknown as ArgumentsHost;

  return { host, status, json };
}

describe('HttpErrorFilter', () => {
  it('preserves existing { error } payloads', () => {
    const filter = new HttpErrorFilter();
    const { host, status, json } = createHost();

    filter.catch(new BadRequestException({ error: 'Parameter address wajib diisi.' }), host);

    expect(status).toHaveBeenCalledWith(400);
    expect(json).toHaveBeenCalledWith({ error: 'Parameter address wajib diisi.' });
  });

  it('normalizes Nest built-in message payloads to { error }', () => {
    const filter = new HttpErrorFilter();
    const { host, status, json } = createHost();

    filter.catch(
      new HttpException(
        { statusCode: 429, message: 'Terlalu banyak permintaan. Coba lagi nanti.' },
        HttpStatus.TOO_MANY_REQUESTS,
      ),
      host,
    );

    expect(status).toHaveBeenCalledWith(429);
    expect(json).toHaveBeenCalledWith({ error: 'Terlalu banyak permintaan. Coba lagi nanti.' });
  });

  it('uses the first message when Nest returns an array of validation messages', () => {
    const filter = new HttpErrorFilter();
    const { host, json } = createHost();

    filter.catch(
      new BadRequestException({
        statusCode: 400,
        message: ['first validation error', 'second validation error'],
      }),
      host,
    );

    expect(json).toHaveBeenCalledWith({ error: 'first validation error' });
  });
});
