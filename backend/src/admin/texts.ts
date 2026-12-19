import { fail } from '../common/fail';
import type { TextDto } from './dto';

export const slugify = (v: string) =>
  v.toLocaleLowerCase('tr').replace(/[çğıöşü]/g, (c) => ({ ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u' })[c]!)
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

/** TR zorunlu; EN adı boşsa İngilizce çeviri hiç kaydedilmez. */
export function categoryTexts(translations: { tr: TextDto; en?: TextDto }) {
  return (['tr', 'en'] as const).flatMap((locale) => {
    const t = translations[locale];
    if (!t?.name) {
      if (locale === 'tr') throw fail(400, 'Türkçe ad zorunlu.');
      return [];
    }
    const slug = slugify(t.slug || t.name);
    if (!slug) throw fail(400, 'Adres (slug) geçersiz.');
    return [{ locale, name: t.name, slug, description: t.description ?? '', seoTitle: t.seoTitle ?? '', seoDescription: t.seoDescription ?? '' }];
  });
}
export const productTexts = (translations: { tr: TextDto; en?: TextDto }) =>
  categoryTexts(translations).map((t) => ({ ...t, summary: translations[t.locale]?.summary ?? '' }));
