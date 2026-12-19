import type { Metadata } from "next";
import { connection } from "next/server";
import "@fontsource/ibm-plex-sans/latin-400.css";
import "@fontsource/ibm-plex-sans/latin-500.css";
import "@fontsource/ibm-plex-sans/latin-600.css";
import "@fontsource/ibm-plex-sans/latin-ext-400.css";
import "@fontsource/ibm-plex-sans/latin-ext-500.css";
import "@fontsource/ibm-plex-sans/latin-ext-600.css";
import "@/styles/panel.css";

export const metadata: Metadata = { title: "Yönetim paneli", robots: { index: false, follow: false } };

export default async function Layout({ children }: { children: React.ReactNode }) {
  await connection();
  return (
    <html lang="tr">
      <body>{children}</body>
    </html>
  );
}
