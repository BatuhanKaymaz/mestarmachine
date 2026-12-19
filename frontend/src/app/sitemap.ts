import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { getProducts } from "@/lib/server-api";
import { href } from "@/lib/site";
import { LOCALES } from "@/lib/types";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await connection();
  const site = process.env.SITE_URL ?? "http://localhost:3000";
  const pages = await Promise.all(LOCALES.map(async (l) => {
    const products = await getProducts(l);
    return [href(l), href(l, "products"), href(l, "contact"), ...products.map((p) => href(l, "products", p.slug))];
  }));
  return pages.flat().map((p) => ({ url: site + p }));
}
