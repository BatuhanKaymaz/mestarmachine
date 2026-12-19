import { connection } from "next/server";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-700.css";
import "@fontsource/ibm-plex-sans/latin-ext-400.css";
import "@fontsource/ibm-plex-sans/latin-ext-500.css";
import "@fontsource/ibm-plex-sans/latin-ext-600.css";
import "@fontsource/ibm-plex-sans/latin-ext-700.css";
import "@/styles/site.css";
import { SITE } from "@/lib/site";
import { asLocale } from "@/lib/locale";

export const metadata = { metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"), title: { default: SITE.name, template: `%s | ${SITE.name}` } };

export default async function Layout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  asLocale(locale);
  await connection(); // CSP nonce için her istekte render
  return (
    <html lang={locale}>
      <body>{children}</body>
    </html>
  );
}
