import type { Metadata } from "next";
import Link from "next/link";
import { MachineList } from "@/components/site/MachineList";
import { ContactButtons, Cta, Photo } from "@/components/site/parts";
import { Shell } from "@/components/site/Shell";
import { getProducts } from "@/lib/server-api";
import { href, MESSAGES } from "@/lib/site";
import { asLocale } from "@/lib/locale";

export async function generateMetadata({ params }: PageProps<"/[locale]">): Promise<Metadata> {
  const locale = asLocale((await params).locale);
  const image = (await getProducts(locale)).find((p) => p.images.length)?.images[0];
  return {
    openGraph: { title: MESSAGES[locale].heroTitle, siteName: "MestarMachine", images: image?.file },
    title: MESSAGES[locale].heroTitle,
    description: MESSAGES[locale].lead,
    alternates: { canonical: href(locale), languages: { tr: href("tr"), en: href("en"), "x-default": href("tr") } },
  };
}

export default async function Home({ params }: PageProps<"/[locale]">) {
  const locale = asLocale((await params).locale);
  const t = MESSAGES[locale];
  const products = await getProducts(locale);
  return (
    <Shell locale={locale} current="home" alternates={{ tr: href("tr"), en: href("en") }}>
      <section className="hero">
        <div className="wrap">
          <div>
            <h1>{t.heroTitle}</h1>
            <p>{t.lead}</p>
            <div className="actions">
              <Link className="btn" href={href(locale, "products")}>{t.see}</Link>
              <ContactButtons locale={locale} />
            </div>
          </div>
          <Photo image={products.find((p) => p.images.length)?.images[0]} label={t.photo} wide />
        </div>
      </section>
      <section>
        <div className="wrap">
          <div className="section-head"><h2>{t.stepsTitle}</h2><p>{t.stepsText}</p></div>
          <MachineList locale={locale} products={products} />
        </div>
      </section>
      <Cta locale={locale} />
    </Shell>
  );
}
