import type { Lang } from "@civic/core";

export const SEO_LOCALES = ["fr", "bn", "en", "ar", "ps"] as const;
export type SeoLocale = (typeof SEO_LOCALES)[number];

export function isSeoLocale(value: string | null | undefined): value is SeoLocale {
  return typeof value === "string" && (SEO_LOCALES as readonly string[]).includes(value);
}

export const EXAM_SLUGS = ["csp", "cr", "naturalisation"] as const;
export type ExamSlug = (typeof EXAM_SLUGS)[number];

type ExamCode = "CSP" | "CR" | "NAT";

export const EXAM_SLUG_INFO: Record<ExamSlug, { code: ExamCode; minLevel: string }> = {
  csp: { code: "CSP", minLevel: "A2" },
  cr: { code: "CR", minLevel: "B1" },
  naturalisation: { code: "NAT", minLevel: "B2" },
};

export interface ExamSlugInfo {
  slug: ExamSlug;
  code: ExamCode;
  minLevel: string;
}

export function getExamSlugInfo(value: string | null | undefined): ExamSlugInfo | null {
  if (!value) return null;
  const info = (EXAM_SLUG_INFO as Record<string, { code: ExamCode; minLevel: string }>)[value];
  return info ? { slug: value as ExamSlug, ...info } : null;
}

export function localePath(lang: Lang, path: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  return `/${lang}${clean === "/" ? "" : clean}`;
}

export function stripLocalePrefix(pathname: string): { locale: SeoLocale | null; rest: string } {
  const parts = pathname.split("/");
  const first = parts[1];
  if (isSeoLocale(first)) {
    const joined = parts.slice(2).join("/");
    return { locale: first, rest: joined ? `/${joined}` : "/" };
  }
  return { locale: null, rest: pathname || "/" };
}

export function localizedAlternates(lang: Lang, path: string) {
  const clean = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  const languages: Record<string, string> = {};
  for (const locale of SEO_LOCALES) languages[locale] = `/${locale}${clean}`;
  languages["x-default"] = `/fr${clean}`;
  return { canonical: `/${lang}${clean}`, languages };
}
