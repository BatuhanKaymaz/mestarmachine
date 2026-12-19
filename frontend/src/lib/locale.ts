import "server-only";
import { notFound } from "next/navigation";
import { LOCALES, type Locale } from "./types";

export function asLocale(value: string): Locale {
  if (!LOCALES.includes(value as Locale)) notFound();
  return value as Locale;
}
