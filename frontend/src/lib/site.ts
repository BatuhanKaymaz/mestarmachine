import type { Locale } from "./types";

const env = (key: string) => process.env[key] || "xxxxxxx";

// Gerçek iletişim bilgileri depoda tutulmaz; .env dosyasından gelir (SITE_PHONE, SITE_TEL, SITE_WHATSAPP, SITE_EMAIL).
export const SITE = { name: "MestarMachine", phone: env("SITE_PHONE"), tel: `tel:${env("SITE_TEL")}`, whatsapp: `https://wa.me/${env("SITE_WHATSAPP")}`, email: env("SITE_EMAIL") };

export const SECTIONS = {
  tr: { products: "urunler", contact: "iletisim" },
  en: { products: "products", contact: "contact" },
} as const;
export type Section = keyof (typeof SECTIONS)["tr"];

export const href = (locale: Locale, section?: Section, slug?: string) =>
  `/${locale}${section ? `/${SECTIONS[locale][section]}` : ""}${slug ? `/${slug}` : ""}`;

export const MESSAGES = {
  tr: {
    home: "Ana sayfa", line: "Simit üretim hattı", contact: "İletişim",
    heroTitle: "Simit üretim hattı", lead: "Fırınlar ve simit üreticileri için. Makineleri inceleyin, teklif için bizi arayın.",
    see: "Makineleri incele", quote: "Teklif iste", call: "Hemen ara", photo: "Makine fotoğrafı",
    desc: "Açıklama", view: "İncele", stepsTitle: "Üretim hattının makineleri", stepsText: "Hamurdan susamlı simide, üretim sırasıyla.", specs: "Teknik özellikler",
    cta: "Fiyat ve teslimat bilgisi için bize ulaşın", email: "E-posta", phone: "Telefon", soon: "Eklenecek",
    subject: "Teklif isteği", skip: "İçeriğe geç",
  },
  en: {
    home: "Home", line: "Simit production line", contact: "Contact",
    heroTitle: "Simit production line", lead: "For bakeries and simit producers. See the machines and call us for a quote.",
    see: "See the machines", quote: "Request a quote", call: "Call now", photo: "Machine photo",
    desc: "Description", view: "View", stepsTitle: "Machines of the production line", stepsText: "From dough to sesame simit, in production order.", specs: "Technical specifications",
    cta: "Contact us for price and delivery details", email: "Email", phone: "Phone", soon: "Coming soon",
    subject: "Quote request", skip: "Skip to content",
  },
} satisfies Record<Locale, Record<string, string>>;
