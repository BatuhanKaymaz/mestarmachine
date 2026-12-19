import { MESSAGES, SITE } from "@/lib/site";
import type { Locale, PublicProduct, SpecText } from "@/lib/types";

export const whatsappUrl = (text?: string) => (text ? `${SITE.whatsapp}?text=${encodeURIComponent(text)}` : SITE.whatsapp);

export function ContactButtons({ locale, subject }: { locale: Locale; subject?: string }) {
  const t = MESSAGES[locale];
  return (
    <>
      <a className="btn wa" href={whatsappUrl(subject && `${t.subject}: ${subject}`)} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <a className="btn ghost call-only" href={SITE.tel}>{t.call}</a>
    </>
  );
}

export function Photo({ image, label, wide }: { image?: PublicProduct["images"][number]; label: string; wide?: boolean }) {
  const shape = wide ? " wide" : "";
  // Görseller sunucuda yeniden boyutlandırılacağı için next/image kullanılmıyor.
  // eslint-disable-next-line @next/next/no-img-element
  return image ? <img className={`photo${shape}`} src={image.file} alt={image.alt} /> : <div className={`ph${shape}`}>{label}</div>;
}

export function Specs({ specs }: { specs: SpecText[] }) {
  return (
    <table>
      <tbody>
        {specs.map((s, i) => (
          <tr key={i}><th scope="row">{s.label}</th><td>{s.value || "—"}</td></tr>
        ))}
      </tbody>
    </table>
  );
}

export function PageTitle({ title, home, homeHref, via }: { title: string; home: string; homeHref: string; via?: { label: string; href: string } }) {
  return (
    <section className="page-title">
      <div className="wrap">
        <p className="crumb"><a href={homeHref}>{home}</a> / {via && <><a href={via.href}>{via.label}</a> / </>}{title}</p>
        <h1>{title}</h1>
      </div>
    </section>
  );
}

export function Cta({ locale }: { locale: Locale }) {
  return (
    <section className="cta">
      <div className="wrap">
        <h2>{MESSAGES[locale].cta}</h2>
        <div className="actions"><ContactButtons locale={locale} /></div>
      </div>
    </section>
  );
}
