import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IsString, MaxLength, MinLength } from 'class-validator';
import type { Request, Response } from 'express';
import type { User } from '../generated/prisma/client';
import { env } from '../common/env';
import { fail } from '../common/fail';
import { AllowPasswordChange, AuthGuard, Me } from '../common/guards';
import { AuthService, REFRESH_DAYS, publicUser } from './auth.service';

class LoginDto {
  @IsString() @MaxLength(50) username: string;
  @IsString() @MaxLength(200) password: string;
}
class ResetDto {
  @IsString() @MaxLength(50) username: string;
  @IsString() @MaxLength(40) code: string;
  @IsString() @MinLength(12) @MaxLength(200) password: string;
}
class CurrentDto {
  @IsString() @MaxLength(200) currentPassword: string;
}
class ChangeDto extends CurrentDto {
  @IsString() @MinLength(12) @MaxLength(200) password: string;
}

const cookieOptions = { httpOnly: true, sameSite: 'strict', secure: env.production, path: '/api/auth' } as const;
const client = (req: Request) => ({ ip: req.ip, userAgent: req.headers['user-agent'] });
const strict = { default: { limit: env.loginLimit, ttl: 60_000 } };

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  private send(res: Response, { refreshToken, ...body }: { refreshToken: string; accessToken: string; user: ReturnType<typeof publicUser> }) {
    res.cookie('refresh', refreshToken, { ...cookieOptions, maxAge: REFRESH_DAYS * 864e5 });
    return body;
  }

  @Post('login') @HttpCode(200) @Throttle(strict)
  async login(@Body() dto: LoginDto, @Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.send(res, await this.auth.login(dto.username, dto.password, client(req)));
  }

  @Post('reset-with-code') @HttpCode(200) @Throttle(strict)
  reset(@Body() dto: ResetDto, @Req() req: Request) {
    return this.auth.resetWithCode(dto.username, dto.code, dto.password, client(req));
  }

  @Post('refresh') @HttpCode(200)
  async refresh(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    const session = await this.auth.refresh(req.cookies?.refresh, client(req));
    if (session) return this.send(res, session);
    res.clearCookie('refresh', cookieOptions);
    throw fail(401, 'Oturum gerekli.');
  }

  @Post('logout') @HttpCode(200)
  async logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    await this.auth.logout(req.cookies?.refresh);
    res.clearCookie('refresh', cookieOptions);
    return {};
  }

  @Get('me') @UseGuards(AuthGuard) @AllowPasswordChange()
  me(@Me() user: User) {
    return publicUser(user);
  }

  @Post('change-password') @HttpCode(200) @UseGuards(AuthGuard) @AllowPasswordChange() @Throttle(strict)
  change(@Me() user: User, @Body() dto: ChangeDto, @Req() req: Request) {
    return this.auth.changePassword(user, dto.currentPassword, dto.password, req.ip);
  }

  @Post('recovery-code') @HttpCode(200) @UseGuards(AuthGuard) @Throttle(strict)
  code(@Me() user: User, @Body() dto: CurrentDto, @Req() req: Request) {
    return this.auth.recoveryCode(user, dto.currentPassword, req.ip);
  }
}
