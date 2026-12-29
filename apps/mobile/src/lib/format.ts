import type { Lang } from "@civic/core";

export const INTL_LOCALES: Record<Lang, string> = {
  fr: "fr-FR",
  bn: "bn-BD",
  en: "en-GB",
  ar: "ar-SA",
  ps: "ps-AF",
};

function toDate(value: string | Date): Date {
  return typeof value === "string" ? new Date(value) : value;
}

export function formatDate(value: string | Date | null | undefined, lang: Lang): string {
  if (!value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat(INTL_LOCALES[lang], {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatDateLong(value: string | Date | null | undefined, lang: Lang): string {
  if (!value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat(INTL_LOCALES[lang], {
      day: "numeric",
      month: "long",
      year: "numeric",
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

export function formatDateTime(value: string | Date | null | undefined, lang: Lang): string {
  if (!value) return "—";
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "—";
  try {
    return new Intl.DateTimeFormat(INTL_LOCALES[lang], {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return date.toISOString();
  }
}

export function formatRelative(value: string | Date, lang: Lang): string {
  const date = toDate(value);
  if (Number.isNaN(date.getTime())) return "";
  const diff = date.getTime() - Date.now();
  const days = Math.round(diff / (1000 * 60 * 60 * 24));
  try {
    const rtf = new Intl.RelativeTimeFormat(INTL_LOCALES[lang], { numeric: "auto" });
    if (Math.abs(days) < 1) {
      const hours = Math.round(diff / (1000 * 60 * 60));
      return rtf.format(hours, "hour");
    }
    return rtf.format(days, "day");
  } catch {
    return formatDate(date, lang);
  }
}
