// Plan Bölüm 5 ile aynı yapı. Gerçek API de bu tipleri döndürür.
export const LOCALES = ["tr", "en"] as const;
export type Locale = (typeof LOCALES)[number];

export type ProductText = { name: string; slug: string; summary: string; description: string; seoTitle: string; seoDescription: string };
export type CategoryText = { name: string; slug: string; description: string; seoTitle: string; seoDescription: string };
export type SpecText = { label: string; value: string };

export type ProductImage = { id: string; file: string; thumb: string; sortOrder: number; alt: Partial<Record<Locale, string>> };
export type ProductSpec = { id: string; sortOrder: number; tr: SpecText; en: SpecText };

export type Product = {
  id: string; code: string; status: "DRAFT" | "PUBLISHED"; featured: boolean; sortOrder: number; categoryId: string;
  translations: { tr: ProductText; en?: ProductText };
  images: ProductImage[]; specs: ProductSpec[];
};
export type Category = { id: string; sortOrder: number; translations: { tr: CategoryText; en?: CategoryText } };

export type Role = "ADMIN" | "EDITOR";
export type User = { id: string; username: string; name: string; role: Role; isActive: boolean; lastLoginAt: string | null; hasRecoveryCode: boolean; mustChangePassword: boolean };
export type AuditLog = { id: string; username: string; action: string; entity: string; ip: string; createdAt: string };

/** Herkese açık uçların dile göre sadeleştirilmiş yanıtı. */
export type PublicProduct = ProductText & {
  code: string; featured: boolean;
  images: { file: string; thumb: string; alt: string }[];
  specs: SpecText[];
  alternates: Partial<Record<Locale, string>>;
};
