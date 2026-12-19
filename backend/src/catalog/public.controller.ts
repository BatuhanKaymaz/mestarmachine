import { Controller, Get, Param, Query } from '@nestjs/common';
import { fail } from '../common/fail';
import { PrismaService } from '../common/prisma.service';
import { productInclude, toPublic } from './catalog.mapper';

@Controller()
export class PublicController {
  constructor(private readonly db: PrismaService) {}

  @Get('health')
  async health() {
    await this.db.$queryRaw`SELECT 1`;
    return { ok: true };
  }

  private async list(locale?: string) {
    const rows = await this.db.product.findMany({
      where: { status: 'PUBLISHED' },
      include: { ...productInclude, category: { include: { translations: true } } },
      orderBy: [{ featured: 'desc' }, { sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
    return rows.map((p) => toPublic(p, locale === 'en' ? 'en' : 'tr')).filter((p) => p !== null);
  }

  @Get('public/products')
  products(@Query('locale') locale?: string) {
    return this.list(locale);
  }

  @Get('public/products/:slug')
  async product(@Param('slug') slug: string, @Query('locale') locale?: string) {
    const found = (await this.list(locale)).find((p) => p.slug === slug);
    if (!found) throw fail(404, 'Bulunamadı.');
    return found;
  }
}
