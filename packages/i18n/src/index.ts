import type { Lang } from "@civic/core";
import { fr, type Dict } from "./locales/fr";
import { bn } from "./locales/bn";
import { en } from "./locales/en";
import { ar } from "./locales/ar";
import { ps } from "./locales/ps";

export const DICTS: Record<Lang, Dict> = { fr, bn, en, ar, ps };

export type TranslationKey = keyof Dict;

export function t(lang: Lang, key: TranslationKey): string {
  return DICTS[lang]?.[key] ?? DICTS.fr[key] ?? key;
}

/** Replace {name} placeholders. */
export function interpolate(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (match, name: string) =>
    name in vars ? String(vars[name]) : match,
  );
}

export function translator(lang: Lang) {
  return (key: TranslationKey, vars?: Record<string, string | number>): string => {
    const value = t(lang, key);
    return vars ? interpolate(value, vars) : value;
  };
}

export type { Dict };
export { fr, bn, en, ar, ps };
