import 'reflect-metadata';
import 'dotenv/config';
import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { join } from 'path';
import { AppModule } from './app.module.js';
import { HttpErrorFilter } from './common/http-error.filter.js';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const publicDir = join(process.cwd(), '../public');
  const port = Number(process.env.PORT) || 3456;

  app.set('x-powered-by', false);
  app.enableCors({
    origin: [
      'https://dompet.lelangu.my.id',
      'http://localhost:5173',
      'http://localhost:3456',
    ],
    methods: ['GET', 'POST'],
    credentials: false,
  });

  // Security headers
  const expressApp = app.getHttpAdapter().getInstance();
  expressApp.use((_req: any, res: any, next: any) => {
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-XSS-Protection', '1; mode=block');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com; img-src 'self' data: https:; connect-src 'self' https://bopenapi.bgwapi.io https://bsc-dataseed.binance.org https://api.trongrid.io https://*.walletconnect.com wss://*.walletconnect.com wss://*.walletconnect.org https://rpc.walletconnect.org https://relay.walletconnect.com;"
    );
    if (process.env.NODE_ENV === 'production') {
      res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
    }
    next();
  });

  app.setGlobalPrefix('api');
  app.useGlobalFilters(new HttpErrorFilter());
  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      exceptionFactory: (errors) => {
        const firstError = errors[0];
        const firstMessage = firstError?.constraints
          ? Object.values(firstError.constraints)[0]
          : 'Request tidak valid.';
        return new BadRequestException({ error: firstMessage });
      },
    }),
  );
  app.useStaticAssets(publicDir);

  const server = app.getHttpAdapter().getInstance();
  server.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(join(publicDir, 'index.html'));
  });

  // Environment validation warnings
  if (!process.env.BITGET_API_KEY || !process.env.BITGET_API_SECRET) {
    console.warn('⚠️  BITGET_API_KEY/BITGET_API_SECRET belum dikonfigurasi.');
  }
  if (!process.env.WALLETCONNECT_PROJECT_ID) {
    console.warn('⚠️  WALLETCONNECT_PROJECT_ID belum dikonfigurasi.');
  }

  await app.listen(port);
  console.log(`Dompet Bitget NestJS server running on http://localhost:${port}`);
}

bootstrap();
