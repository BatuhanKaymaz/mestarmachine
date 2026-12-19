import { CanActivate, ExecutionContext, Injectable, SetMetadata, createParamDecorator } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { User } from '../generated/prisma/client';
import { env } from './env';
import { fail } from './fail';
import { PrismaService } from './prisma.service';

export type AuthRequest = Request & { user: User };
export const Me = createParamDecorator((_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<AuthRequest>().user);
export const AdminOnly = () => SetMetadata('adminOnly', true);
export const AllowPasswordChange = () => SetMetadata('allowPasswordChange', true);

/** Her istekte kullanıcı ve oturum ailesi veritabanından doğrulanır. */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly jwt: JwtService, private readonly db: PrismaService, private readonly reflector: Reflector) {}

  async canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<AuthRequest>();
    const token = req.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    const payload = token ? await this.jwt.verifyAsync<{ sub: string; fid: string }>(token, { algorithms: ['HS256'] }).catch(() => null) : null;
    if (!payload) throw fail(401, 'Oturum gerekli.');
    const user = await this.db.user.findFirst({
      where: { id: payload.sub, isActive: true, tokens: { some: { familyId: payload.fid, revokedAt: null, expiresAt: { gt: new Date() } } } },
    });
    if (!user) throw fail(401, 'Oturum gerekli.');
    req.user = user;
    const flag = (key: string) => this.reflector.getAllAndOverride<boolean>(key, [ctx.getHandler(), ctx.getClass()]);
    if (user.mustChangePassword && !flag('allowPasswordChange')) throw fail(403, 'Önce parolanızı değiştirin.');
    if (flag('adminOnly') && user.role !== 'ADMIN') throw fail(403, 'Yetkiniz yok.');
    return true;
  }
}

/** Yazma isteklerinde Origin başlığı varsa sitemizin adresi olmalı (CSRF). */
@Injectable()
export class OriginGuard implements CanActivate {
  canActivate(ctx: ExecutionContext) {
    const req = ctx.switchToHttp().getRequest<Request>();
    const origin = req.headers.origin;
    if (req.method !== 'GET' && origin && !env.origins.includes(origin)) throw fail(403, 'Geçersiz kaynak.');
    return true;
  }
}
