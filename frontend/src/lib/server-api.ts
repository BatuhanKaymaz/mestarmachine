import "server-only";
import type { Locale, PublicProduct } from "./types";

const base = process.env.API_URL ?? "http://127.0.0.1:3000";

async function get<T>(path: string): Promise<T | null> {
  const res = await fetch(`${base}/api/public${path}`, { cache: "no-store", headers: { "X-Internal-Key": process.env.INTERNAL_API_KEY ?? "" } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${res.status}: ${path}`);
  return res.json();
}

export const getProducts = async (locale: Locale) => (await get<PublicProduct[]>(`/products?locale=${locale}`)) ?? [];
export const getProduct = (locale: Locale, slug: string) => get<PublicProduct>(`/products/${encodeURIComponent(slug)}?locale=${locale}`);
