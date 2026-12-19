import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MachineList } from "@/components/site/MachineList";
import { ContactButtons, Cta, PageTitle, whatsappUrl } from "@/components/site/parts";
import { Shell } from "@/components/site/Shell";
import { getProducts } from "@/lib/server-api";
import { href, MESSAGES, SECTIONS, SITE } from "@/lib/site";
import type { Locale } from "@/lib/types";

async function resolve(params: PageProps<"/[locale]/[section]">["params"]) {
  const { locale, section } = (await params) as { locale: Locale; section: string };
  const key = (["products", "contact"] as const).find((k) => SECTIONS[locale]?.[k] === section);
  if (!key) notFound();
  const t = MESSAGES[locale];
  return { locale, key, t, title: key === "products" ? t.line : t.contact };
}

export async function generateMetadata({ params }: PageProps<"/[locale]/[section]">): Promise<Metadata> {
  const { locale, key, t, title } = await resolve(params);
  return {
    title,
    description: key === "products" ? t.lead : t.cta,
    alternates: { canonical: href(locale, key), languages: { tr: href("tr", key), en: href("en", key), "x-default": href("tr", key) } },
  };
}

export default async function SectionPage({ params }: PageProps<"/[locale]/[section]">) {
  const { locale, key, t, title } = await resolve(params);
  return (
    <Shell locale={locale} current={key} alternates={{ tr: href("tr", key), en: href("en", key) }}>
      <PageTitle title={title} home={t.home} homeHref={href(locale)} />
      {key === "products" ? (
        <>
          <section><div className="wrap"><MachineList locale={locale} products={await getProducts(locale)} /></div></section>
          <Cta locale={locale} />
        </>
      ) : (
        <section>
          <div className="wrap">
            <div className="narrow">
              <h2>{SITE.name}</h2>
              <table>
                <tbody>
                  <tr><th scope="row">{t.phone}</th><td><a className="more" href={whatsappUrl()} target="_blank" rel="noopener noreferrer">{SITE.phone}</a></td></tr>
                  <tr><th scope="row">{t.email}</th><td>{SITE.email ? <a className="more" href={`mailto:${SITE.email}`}>{SITE.email}</a> : t.soon}</td></tr>
                </tbody>
              </table>
              <div className="actions gap-top"><ContactButtons locale={locale} /></div>
            </div>
          </div>
        </section>
      )}
    </Shell>
  );
}
