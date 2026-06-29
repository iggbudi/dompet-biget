import { ArgumentsHost, Catch, ExceptionFilter, HttpException } from '@nestjs/common';
import { Response } from 'express';

@Catch(HttpException)
export class HttpErrorFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const status = exception.getStatus();
    const payload = exception.getResponse();

    if (payload && typeof payload === 'object' && 'error' in payload) {
      return response.status(status).json(payload);
    }

    const message =
      payload && typeof payload === 'object' && 'message' in payload
        ? Array.isArray((payload as { message: unknown }).message)
          ? (payload as { message: string[] }).message[0]
          : String((payload as { message: unknown }).message)
        : exception.message;

    return response.status(status).json({
      error: message || 'Request gagal.',
    });
  }
}
