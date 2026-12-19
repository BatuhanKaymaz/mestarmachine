import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Req, UseGuards } from '@nestjs/common';
import type { User } from '../generated/prisma/client';
import { AuthService, publicUser } from '../auth/auth.service';
import { assertStrong, hashSecret } from '../auth/passwords';
import { AuditService } from '../common/audit.service';
import { fail } from '../common/fail';
import { AdminOnly, AuthGuard, Me, type AuthRequest } from '../common/guards';
import { PrismaService } from '../common/prisma.service';
import { toCategory } from '../catalog/catalog.mapper';
import { ActiveDto, CategoryDto, PasswordDto, UserDto } from './dto';
import { categoryTexts } from './texts';

const include = { translations: true } as const;

@Controller('admin/categories')
@UseGuards(AuthGuard)
export class CategoriesController {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService) {}

  @Get()
  async list() {
    return (await this.db.category.findMany({ include, orderBy: { sortOrder: 'asc' } })).map(toCategory);
  }

  @Post() @HttpCode(200)
  async create(@Body() dto: CategoryDto, @Me() user: User, @Req() req: AuthRequest) {
    const texts = categoryTexts(dto.translations);
    const row = await this.db.category.create({ data: { sortOrder: dto.sortOrder ?? 0, translations: { create: texts } }, include });
    await this.audit.log(user, req.ip, 'Kategori eklendi', texts[0].name);
    return toCategory(row);
  }

  @Put(':id')
  async update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: CategoryDto, @Me() user: User, @Req() req: AuthRequest) {
    if (!(await this.db.category.count({ where: { id } }))) throw fail(404, 'Kategori bulunamadı.');
    const texts = categoryTexts(dto.translations);
    const row = await this.db.category.update({ where: { id }, data: { sortOrder: dto.sortOrder ?? 0, translations: { deleteMany: {}, create: texts } }, include });
    await this.audit.log(user, req.ip, 'Kategori güncellendi', texts[0].name);
    return toCategory(row);
  }

  @Delete(':id') @AdminOnly()
  async remove(@Param('id', ParseUUIDPipe) id: string, @Me() user: User, @Req() req: AuthRequest) {
    const row = await this.db.category.findUnique({ where: { id }, include: { ...include, _count: { select: { products: true } } } });
    if (!row) throw fail(404, 'Kategori bulunamadı.');
    if (row._count.products) throw fail(409, 'Ürünü olan kategori silinemez.');
    await this.db.category.delete({ where: { id } });
    await this.audit.log(user, req.ip, 'Kategori silindi', row.translations.find((t) => t.locale === 'tr')?.name);
    return {};
  }
}

@Controller('admin')
@UseGuards(AuthGuard)
@AdminOnly()
export class UsersController {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService, private readonly auth: AuthService) {}

  @Get('audit-logs')
  logs() {
    return this.db.auditLog.findMany({ orderBy: { createdAt: 'desc' }, take: 200, omit: { userId: true } });
  }

  @Get('users')
  async list() {
    return (await this.db.user.findMany({ orderBy: { createdAt: 'asc' } })).map(publicUser);
  }

  @Post('users') @HttpCode(200)
  async create(@Body() dto: UserDto, @Me() me: User, @Req() req: AuthRequest) {
    if (await this.db.user.count({ where: { username: dto.username } })) throw fail(409, 'Bu kullanıcı adı alınmış.');
    assertStrong(dto.password, dto.username);
    const user = await this.db.user.create({
      data: { username: dto.username, name: dto.name || dto.username, role: dto.role, passwordHash: await hashSecret(dto.password) },
    });
    await this.audit.log(me, req.ip, 'Kullanıcı eklendi', user.username);
    return publicUser(user);
  }

  private async other(id: string, me: User) {
    const user = await this.db.user.findUnique({ where: { id } });
    if (!user || user.id === me.id) throw fail(400, 'Bu işlem kendi hesabınıza uygulanamaz.');
    return user;
  }

  @Post('users/:id/reset-password') @HttpCode(200)
  async reset(@Param('id', ParseUUIDPipe) id: string, @Body() dto: PasswordDto, @Me() me: User, @Req() req: AuthRequest) {
    const user = await this.other(id, me);
    assertStrong(dto.password, user.username);
    await this.db.user.update({
      where: { id },
      data: { passwordHash: await hashSecret(dto.password), mustChangePassword: true, recoveryCodeHash: null, failedLogins: 0, lockedUntil: null },
    });
    await this.auth.revoke({ userId: id });
    await this.audit.log(me, req.ip, 'Parola sıfırlandı', user.username);
    return {};
  }

  @Put('users/:id')
  async active(@Param('id', ParseUUIDPipe) id: string, @Body() dto: ActiveDto, @Me() me: User, @Req() req: AuthRequest) {
    const user = await this.other(id, me);
    await this.db.user.update({ where: { id }, data: { isActive: dto.isActive } });
    await this.auth.revoke({ userId: id });
    await this.audit.log(me, req.ip, dto.isActive ? 'Kullanıcı etkinleştirildi' : 'Kullanıcı pasifleştirildi', user.username);
    return {};
  }
}
