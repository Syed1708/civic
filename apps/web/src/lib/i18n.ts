import type { Lang } from "@civic/core";
import { translator, type TranslationKey } from "@civic/i18n";

export const LANG_COOKIE = "civic_lang";

export function resolveLang(value?: string | null): Lang {
  const allowed: Lang[] = ["fr", "bn", "en", "ar", "ps"];
  return allowed.includes(value as Lang) ? (value as Lang) : "bn";
}

export function getT(lang: Lang) {
  const translate = translator(lang);
  return (key: TranslationKey, vars?: Record<string, string | number>) => translate(key, vars);
}
