import { Body, Controller, Delete, Get, HttpCode, Param, ParseUUIDPipe, Post, Put, Req, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { User } from '../generated/prisma/client';
import { AuditService } from '../common/audit.service';
import { fail } from '../common/fail';
import { AuthGuard, Me, type AuthRequest } from '../common/guards';
import { PrismaService } from '../common/prisma.service';
import { productInclude, toProduct } from '../catalog/catalog.mapper';
import { ImageDto, OrderDto, ProductDto } from './dto';
import { ImagesService } from './images.service';
import { productTexts } from './texts';

const Id = (name = 'id') => Param(name, ParseUUIDPipe);

@Controller('admin/products')
@UseGuards(AuthGuard)
export class ProductsController {
  constructor(private readonly db: PrismaService, private readonly audit: AuditService, private readonly images: ImagesService) {}

  private async find(id: string) {
    const row = await this.db.product.findUnique({ where: { id }, include: productInclude });
    if (!row) throw fail(404, 'Ürün bulunamadı.');
    return row;
  }
  private async done(user: User, req: AuthRequest, action: string, id: string) {
    const row = await this.find(id);
    await this.audit.log(user, req.ip, action, row.code);
    return toProduct(row);
  }
  private async data(dto: ProductDto) {
    if (!(await this.db.category.count({ where: { id: dto.categoryId } }))) throw fail(400, 'Kategori seçin.');
    const scalar = { code: dto.code, categoryId: dto.categoryId, status: dto.status, featured: dto.featured, sortOrder: dto.sortOrder ?? 0 };
    const specs = dto.specs.map((s, i) => ({
      sortOrder: i,
      translations: { create: (['tr', 'en'] as const).map((locale) => ({ locale, label: s[locale].label ?? '', value: s[locale].value ?? '' })) },
    }));
    return { scalar, translations: productTexts(dto.translations), specs };
  }

  @Get()
  async list() {
    const rows = await this.db.product.findMany({ include: productInclude, orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }] });
    return rows.map(toProduct);
  }

  @Post() @HttpCode(200)
  async create(@Body() dto: ProductDto, @Me() user: User, @Req() req: AuthRequest) {
    const { scalar, translations, specs } = await this.data(dto);
    const row = await this.db.product.create({ data: { ...scalar, translations: { create: translations }, specs: { create: specs } } });
    return this.done(user, req, 'Ürün eklendi', row.id);
  }

  @Put(':id')
  async update(@Id() id: string, @Body() dto: ProductDto, @Me() user: User, @Req() req: AuthRequest) {
    await this.find(id);
    const { scalar, translations, specs } = await this.data(dto);
    await this.db.product.update({
      where: { id },
      data: { ...scalar, translations: { deleteMany: {}, create: translations }, specs: { deleteMany: {}, create: specs } },
    });
    return this.done(user, req, 'Ürün güncellendi', id);
  }

  @Delete(':id')
  async remove(@Id() id: string, @Me() user: User, @Req() req: AuthRequest) {
    const row = await this.find(id);
    await this.db.product.delete({ where: { id } });
    await this.images.remove(row.images);
    await this.audit.log(user, req.ip, 'Ürün silindi', row.code);
    return {};
  }

  @Post(':id/images') @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 0 } }))
  async upload(@Id() id: string, @UploadedFile() file: Express.Multer.File | undefined, @Me() user: User, @Req() req: AuthRequest) {
    const row = await this.find(id);
    if (!file) throw fail(400, 'Dosya seçin.');
    if (row.images.length >= 10) throw fail(400, 'Bir ürüne en çok 10 görsel eklenebilir.');
    const stored = await this.images.store(file.buffer);
    await this.db.productImage.create({ data: { productId: id, ...stored, sortOrder: row.images.length } });
    return this.done(user, req, 'Görsel yüklendi', id);
  }

  @Put(':id/images')
  async order(@Id() id: string, @Body() dto: OrderDto, @Me() user: User, @Req() req: AuthRequest) {
    const row = await this.find(id);
    await this.db.$transaction(
      row.images.map((i) => this.db.productImage.update({ where: { id: i.id }, data: { sortOrder: dto.order.indexOf(i.id) } })),
    );
    return this.done(user, req, 'Görseller sıralandı', id);
  }

  private async image(productId: string, imageId: string) {
    const image = await this.db.productImage.findFirst({ where: { id: imageId, productId } });
    if (!image) throw fail(404, 'Görsel bulunamadı.');
    return image;
  }

  @Put(':id/images/:imageId')
  async alt(@Id() id: string, @Id('imageId') imageId: string, @Body() dto: ImageDto, @Me() user: User, @Req() req: AuthRequest) {
    await this.image(id, imageId);
    const create = (['tr', 'en'] as const).filter((l) => dto.alt[l]).map((locale) => ({ locale, alt: dto.alt[locale]! }));
    await this.db.productImage.update({ where: { id: imageId }, data: { translations: { deleteMany: {}, create } } });
    return this.done(user, req, 'Görsel açıklaması güncellendi', id);
  }

  @Delete(':id/images/:imageId')
  async removeImage(@Id() id: string, @Id('imageId') imageId: string, @Me() user: User, @Req() req: AuthRequest) {
    const image = await this.image(id, imageId);
    await this.db.productImage.delete({ where: { id: imageId } });
    await this.images.remove([image]);
    return this.done(user, req, 'Görsel silindi', id);
  }
}
