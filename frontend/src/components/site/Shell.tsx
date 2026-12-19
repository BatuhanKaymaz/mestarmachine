import Link from "next/link";
import { href, MESSAGES, SITE, type Section } from "@/lib/site";
import { Logo } from "@/components/Logo";
import { LOCALES, type Locale } from "@/lib/types";

type Props = { locale: Locale; current: Section | "home"; alternates: Partial<Record<Locale, string>>; children: React.ReactNode };

export function Shell({ locale, current, alternates, children }: Props) {
  const t = MESSAGES[locale];
  const nav = [
    ["home", t.home, href(locale)],
    ["products", t.line, href(locale, "products")],
    ["contact", t.contact, href(locale, "contact")],
  ];
  return (
    <>
      <a className="skip" href="#main">{t.skip}</a>
      <header>
        <div className="wrap bar">
          <Link className="logo" href={href(locale)}><Logo /></Link>
          <nav>
            {nav.map(([key, label, to]) => (
              <Link key={key} href={to} aria-current={key === current ? "page" : undefined}>{label}</Link>
            ))}
          </nav>
          <div className="lang" translate="no">
            {LOCALES.map((l) => alternates[l] && (
              <a key={l} href={alternates[l]} hrefLang={l} aria-current={l === locale ? "true" : undefined}>{l.toUpperCase()}</a>
            ))}
          </div>
        </div>
      </header>
      <main id="main">{children}</main>
      <a className="btn wa float-wa" href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp</a>
      <footer>
        <div className="wrap">
          <span>© {SITE.name}</span>
          <a href={SITE.whatsapp} target="_blank" rel="noopener noreferrer">WhatsApp {SITE.phone}</a>
        </div>
      </footer>
    </>
  );
}
