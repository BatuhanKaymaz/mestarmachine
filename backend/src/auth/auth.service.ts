import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomBytes, randomUUID } from 'node:crypto';
import type { User } from '../generated/prisma/client';
import { AuditService } from '../common/audit.service';
import { fail } from '../common/fail';
import { PrismaService } from '../common/prisma.service';
import { assertStrong, hashSecret, newRecoveryCode, sha256, verifySecret } from './passwords';

export const REFRESH_DAYS = 7;
const SESSION_MAX_MS = 30 * 864e5;
export type Client = { ip?: string; userAgent?: string };

export const publicUser = (u: User) => ({
  id: u.id, username: u.username, name: u.name, role: u.role, isActive: u.isActive,
  lastLoginAt: u.lastLoginAt, hasRecoveryCode: !!u.recoveryCodeHash, mustChangePassword: u.mustChangePassword,
});

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService, private readonly jwt: JwtService, private readonly audit: AuditService) {}

  private async issue(user: User, familyId: string, client: Client, sessionStartedAt = new Date()) {
    const refreshToken = randomBytes(32).toString('base64url');
    await this.db.refreshToken.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } }); // süresi dolanları temizle
    await this.db.refreshToken.create({
      data: { userId: user.id, familyId, sessionStartedAt, tokenHash: sha256(refreshToken), expiresAt: new Date(Date.now() + REFRESH_DAYS * 864e5), ip: client.ip, userAgent: client.userAgent?.slice(0, 200) },
    });
    const accessToken = await this.jwt.signAsync({ sub: user.id, fid: familyId });
    return { refreshToken, accessToken, user: publicUser(user) };
  }

  revoke(where: { userId?: string; familyId?: string }) {
    return this.db.refreshToken.updateMany({ where: { ...where, revokedAt: null }, data: { revokedAt: new Date() } });
  }

  /** Parola ya da kurtarma kodu ile doğrulama; hatalarda sayaç ve kilit. */
  private async check(username: string, secret: string, field: 'passwordHash' | 'recoveryCodeHash', message: string, client: Client) {
    const name = username.trim().toLowerCase();
    const user = await this.db.user.findUnique({ where: { username: name } });
    const ok = await verifySecret(secret, user?.[field]);
    const locked = !!user?.lockedUntil && user.lockedUntil > new Date();
    if (!user || !user.isActive || locked || !ok) {
      if (user && !locked) {
        const { failedLogins } = await this.db.user.update({ where: { id: user.id }, data: { failedLogins: { increment: 1 } } });
        if (failedLogins >= 5) await this.db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: new Date(Date.now() + 15 * 6e4) } });
      }
      await this.audit.log({ username: name || '—' }, client.ip, 'Başarısız giriş');
      throw fail(401, message);
    }
    return this.db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null, lastLoginAt: new Date() } });
  }

  async login(username: string, password: string, client: Client) {
    const user = await this.check(username, password, 'passwordHash', 'Kullanıcı adı veya parola hatalı.', client);
    await this.audit.log(user, client.ip, 'Giriş yapıldı');
    return this.issue(user, randomUUID(), client);
  }

  async refresh(token: string | undefined, client: Client) {
    const row = token ? await this.db.refreshToken.findUnique({ where: { tokenHash: sha256(token) }, include: { user: true } }) : null;
    if (!row) return null;
    // Tek adımda "kullanıldı" işaretlenir; zaten işaretliyse token çalınmış olabilir.
    const { count } = await this.db.refreshToken.updateMany({ where: { id: row.id, revokedAt: null }, data: { revokedAt: new Date() } });
    if (!count) {
      await this.revoke({ familyId: row.familyId });
      return null;
    }
    if (row.expiresAt < new Date() || !row.user.isActive || Date.now() - row.sessionStartedAt.getTime() > SESSION_MAX_MS) return null;
    return this.issue(row.user, row.familyId, client, row.sessionStartedAt);
  }

  async logout(token: string | undefined) {
    const row = token ? await this.db.refreshToken.findUnique({ where: { tokenHash: sha256(token) } }) : null;
    if (row) await this.revoke({ familyId: row.familyId });
  }

  async recoveryCode(user: User, currentPassword: string, ip?: string) {
    if (!(await verifySecret(currentPassword, user.passwordHash))) throw fail(400, 'Mevcut parola hatalı.');
    const recoveryCode = newRecoveryCode();
    await this.db.user.update({ where: { id: user.id }, data: { recoveryCodeHash: await hashSecret(recoveryCode) } });
    await this.audit.log(user, ip, 'Kurtarma kodu oluşturuldu', user.username);
    return { recoveryCode };
  }

  async changePassword(user: User, currentPassword: string, password: string, ip?: string) {
    if (!(await verifySecret(currentPassword, user.passwordHash))) throw fail(400, 'Mevcut parola hatalı.');
    if (currentPassword === password) throw fail(400, 'Yeni parola eskisinden farklı olmalı.');
    assertStrong(password, user.username);
    // İlk parola belirlemede kurtarma kodu da verilir.
    const recoveryCode = user.mustChangePassword ? newRecoveryCode() : undefined;
    await this.db.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashSecret(password), mustChangePassword: false, ...(recoveryCode && { recoveryCodeHash: await hashSecret(recoveryCode) }) },
    });
    await this.revoke({ userId: user.id });
    await this.audit.log(user, ip, 'Parola değiştirildi', user.username);
    return { recoveryCode };
  }

  async resetWithCode(username: string, code: string, password: string, client: Client) {
    assertStrong(password, username.trim().toLowerCase());
    const user = await this.check(username, code.trim().toUpperCase(), 'recoveryCodeHash', 'Kullanıcı adı veya kurtarma kodu hatalı.', client);
    const recoveryCode = newRecoveryCode();
    await this.db.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashSecret(password), recoveryCodeHash: await hashSecret(recoveryCode), mustChangePassword: false },
    });
    await this.revoke({ userId: user.id });
    await this.audit.log(user, client.ip, 'Parola kurtarma koduyla sıfırlandı', user.username);
    return { recoveryCode };
  }
}
