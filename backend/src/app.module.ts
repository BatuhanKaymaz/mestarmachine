import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import type { Request } from 'express';
import { CategoriesController, UsersController } from './admin/admin.controller';
import { ImagesService } from './admin/images.service';
import { ProductsController } from './admin/products.controller';
import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { PublicController } from './catalog/public.controller';
import { AuditService } from './common/audit.service';
import { env } from './common/env';
import { OriginGuard } from './common/guards';
import { PrismaService } from './common/prisma.service';

@Module({
  imports: [
    JwtModule.register({ secret: env.jwtSecret, signOptions: { algorithm: 'HS256', expiresIn: '15m' } }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: env.globalLimit }],
      // Sitenin sunucu tarafı okumaları (gizli anahtarla) sınıra takılmaz.
      skipIf: (ctx) => {
        const req = ctx.switchToHttp().getRequest<Request>();
        return req.method === 'GET' && req.path.startsWith('/api/public/') && req.headers['x-internal-key'] === env.internalKey;
      },
    }),
  ],
  controllers: [PublicController, AuthController, ProductsController, CategoriesController, UsersController],
  providers: [
    PrismaService, AuditService, AuthService, ImagesService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_GUARD, useClass: OriginGuard },
  ],
})
export class AppModule {}
