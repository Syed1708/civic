import type { Lang } from "@civic/core";

export const PREMIUM_PRICE_CENTS = 699;
export const PREMIUM_CURRENCY = "EUR";
export const PREMIUM_ACCESS_MONTHS = 3;
export const LEGAL_VERSION = "2026-12-17";
export const LEGAL_UPDATED_AT = "17 décembre 2026";

export const INTL_LOCALES: Record<Lang, string> = {
  fr: "fr-FR",
  bn: "bn-BD",
  en: "en-GB",
  ar: "ar",
  ps: "ps-AF",
};

export function formatPremiumPrice(lang: Lang): string {
  return new Intl.NumberFormat(INTL_LOCALES[lang], {
    style: "currency",
    currency: PREMIUM_CURRENCY,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(PREMIUM_PRICE_CENTS / 100);
}

export function formatLegalDate(lang: Lang, date: Date): string {
  return new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function addMonthsClamped(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getDate();
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(day, lastDay));
  return result;
}

export function addDays(date: Date, days: number): Date {
  return new Date(date.getTime() + days * 24 * 60 * 60 * 1000);
}
