import 'reflect-metadata';
import { env } from './common/env';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import cookieParser from 'cookie-parser';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import path from 'node:path';
import { AppModule } from './app.module';
import { ErrorsFilter } from './common/errors.filter';
import { fail } from './common/fail';

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, { bodyParser: false });
  app.set('trust proxy', 1); // önünde yalnız Caddy (geliştirmede Next) var
  app.use(helmet());
  app.use(cookieParser());
  app.useBodyParser('json', { limit: '100kb' });
  app.useStaticAssets(path.resolve(env.uploadDir), { prefix: '/uploads/', index: false, dotfiles: 'deny' });
  // Kişisel yanıtlar hiçbir ara bellekte tutulmaz.
  app.use(['/api/auth', '/api/admin'], (_req: Request, res: Response, next: NextFunction) => { res.setHeader('Cache-Control', 'no-store'); next(); });
  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true, exceptionFactory: () => fail(400, 'Alanları kontrol edin: eksik ya da geçersiz değer var.') }));
  app.useGlobalFilters(new ErrorsFilter());
  app.enableShutdownHooks();
  await app.listen(env.port, env.production ? '0.0.0.0' : '127.0.0.1');
}
void bootstrap();
