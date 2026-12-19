// Veritabanı satırlarını front-end'in beklediği biçime (frontend/src/lib/types.ts) çevirir.
import type { Prisma } from '../generated/prisma/client';

export const productInclude = {
  translations: true,
  images: { include: { translations: true }, orderBy: { sortOrder: 'asc' } },
  specs: { include: { translations: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.ProductInclude;
export type ProductRow = Prisma.ProductGetPayload<{ include: typeof productInclude }>;
export type CategoryRow = Prisma.CategoryGetPayload<{ include: { translations: true } }>;

const text = (t: CategoryRow['translations'][number] | ProductRow['translations'][number]) => ({
  name: t.name, slug: t.slug, description: t.description, seoTitle: t.seoTitle, seoDescription: t.seoDescription,
});
const productText = (t: ProductRow['translations'][number]) => ({ ...text(t), summary: t.summary });

export const toCategory = (c: CategoryRow) => ({
  id: c.id, sortOrder: c.sortOrder,
  translations: Object.fromEntries(c.translations.map((t) => [t.locale, text(t)])),
});

export const toProduct = (p: ProductRow) => ({
  id: p.id, code: p.code, status: p.status, featured: p.featured, sortOrder: p.sortOrder, categoryId: p.categoryId,
  translations: Object.fromEntries(p.translations.map((t) => [t.locale, productText(t)])),
  images: p.images.map((i) => ({
    id: i.id, file: i.file, thumb: i.thumb, sortOrder: i.sortOrder,
    alt: Object.fromEntries(i.translations.map((t) => [t.locale, t.alt])),
  })),
  specs: p.specs.map((s) => {
    const pair = (l: 'tr' | 'en') => {
      const t = s.translations.find((x) => x.locale === l);
      return { label: t?.label ?? '', value: t?.value ?? '' };
    };
    return { id: s.id, sortOrder: s.sortOrder, tr: pair('tr'), en: pair('en') };
  }),
});

/** Herkese açık yanıt: yalnız o dilde (kategorisiyle birlikte) çevirisi olan ürün. */
export function toPublic(p: ProductRow & { category: CategoryRow }, locale: 'tr' | 'en') {
  const visible = (l: string) => p.translations.some((t) => t.locale === l) && p.category.translations.some((t) => t.locale === l);
  if (!visible(locale)) return null;
  const t = p.translations.find((x) => x.locale === locale)!;
  return {
    ...productText(t), code: p.code, featured: p.featured,
    images: p.images.map((i) => ({ file: i.file, thumb: i.thumb, alt: i.translations.find((a) => a.locale === locale)?.alt || t.name })),
    specs: p.specs.flatMap((s) => s.translations.filter((x) => x.locale === locale && x.label).map((x) => ({ label: x.label, value: x.value }))),
    alternates: Object.fromEntries(p.translations.filter((x) => visible(x.locale)).map((x) => [x.locale, x.slug])),
  };
}
