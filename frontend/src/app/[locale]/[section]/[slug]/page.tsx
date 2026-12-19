import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { ContactButtons, PageTitle, Photo, Specs } from "@/components/site/parts";
import { Shell } from "@/components/site/Shell";
import { getProduct } from "@/lib/server-api";
import { href, MESSAGES, SECTIONS, SITE } from "@/lib/site";
import { LOCALES, type Locale, type PublicProduct } from "@/lib/types";

async function resolve(params: PageProps<"/[locale]/[section]/[slug]">["params"]) {
  const { locale, section, slug } = (await params) as { locale: Locale; section: string; slug: string };
  if (SECTIONS[locale]?.products !== section) notFound();
  const product = await getProduct(locale, slug);
  if (!product) notFound();
  return { locale, product };
}

const links = (p: PublicProduct) =>
  Object.fromEntries(LOCALES.filter((l) => p.alternates[l]).map((l) => [l, href(l, "products", p.alternates[l])]));

export async function generateMetadata({ params }: PageProps<"/[locale]/[section]/[slug]">): Promise<Metadata> {
  const { locale, product } = await resolve(params);
  const languages = links(product);
  return {
    openGraph: { title: product.name, siteName: SITE.name, images: product.images[0]?.file },
    title: product.seoTitle || product.name,
    description: product.seoDescription || product.summary || MESSAGES[locale].lead,
    alternates: { canonical: href(locale, "products", product.slug), languages: { ...languages, "x-default": languages.tr } },
  };
}

export default async function ProductPage({ params }: PageProps<"/[locale]/[section]/[slug]">) {
  const { locale, product } = await resolve(params);
  const t = MESSAGES[locale];
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const jsonLd = { "@context": "https://schema.org", "@type": "Product", name: product.name, sku: product.code, description: product.summary || undefined, brand: { "@type": "Brand", name: SITE.name } };
  return (
    <Shell locale={locale} current="products" alternates={links(product)}>
      <script type="application/ld+json" nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <PageTitle title={product.name} home={t.home} homeHref={href(locale)} via={{ label: t.line, href: href(locale, "products") }} />
      <section>
        <div className="wrap detail">
          <div>
            <Photo image={product.images[0]} label={t.photo} />
            {product.images.length > 1 && (
              <div className="thumbs">
                {product.images.slice(1).map((i) => (
                  <a key={i.file} href={i.file} target="_blank" rel="noopener">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={i.thumb} alt={i.alt} />
                  </a>
                ))}
              </div>
            )}
          </div>
          <div>
            <p className="code">{product.code}</p>
            {product.summary && <p className="lead-sm">{product.summary}</p>}
            <div className="actions"><ContactButtons locale={locale} subject={product.name} /></div>
            <h2 className="gap-top">{t.specs}</h2>
            <Specs specs={product.specs} />
          </div>
        </div>
      </section>
      {product.description && (
        <section><div className="wrap"><h2>{t.desc}</h2><p className="mt prose">{product.description}</p></div></section>
      )}
    </Shell>
  );
}
