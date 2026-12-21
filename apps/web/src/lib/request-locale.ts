import "server-only";
import { headers } from "next/headers";
import { isSeoLocale, type SeoLocale } from "@/lib/seo-locales";

/** Locale taken from the /{locale}/... URL prefix, set by proxy.ts. */
export async function getRequestLocale(): Promise<SeoLocale | null> {
  const store = await headers();
  const value = store.get("x-civic-locale");
  return isSeoLocale(value) ? value : null;
}
