import type { Lang, LanguageSettings, Localized } from "./types";

export const RTL_LANGS: readonly Lang[] = ["ar", "ps"] as const;

export function isRtl(lang: Lang): boolean {
  return RTL_LANGS.includes(lang);
}

/** Resolve a localized value, falling back to French then to any available translation. */
export function resolve(localized: Localized, lang: Lang): string {
  const direct = localized[lang];
  if (direct && direct.trim()) return direct;
  if (localized.fr?.trim()) return localized.fr;
  for (const candidate of ["en", "ar", "bn", "ps"] as const) {
    const value = localized[candidate];
    if (value && value.trim()) return value;
  }
  return "";
}

export function hasTranslation(localized: Localized, lang: Lang): boolean {
  return Boolean(localized[lang]?.trim());
}

export interface DisplayText {
  lang: Lang;
  text: string;
  isPrimary: boolean;
}

/**
 * The two lines a learner sees: French plus their chosen language.
 * `showFrench` can be turned off, but French is the exam language so it is
 * on by default.
 */
export function displayPair(localized: Localized, settings: LanguageSettings): DisplayText[] {
  const out: DisplayText[] = [];
  const translationLang = settings.questionLanguage;
  const translationAvailable =
    translationLang !== "fr" && hasTranslation(localized, translationLang);

  if (settings.showFrench) {
    out.push({ lang: "fr", text: localized.fr, isPrimary: !translationAvailable || !settings.showTranslation });
  }

  if (settings.showTranslation && translationAvailable) {
    out.push({
      lang: translationLang,
      text: localized[translationLang] as string,
      isPrimary: !settings.showFrench,
    });
  }

  if (out.length === 0) {
    out.push({ lang: "fr", text: localized.fr, isPrimary: true });
  }

  return out;
}

/** Read a Localized object out of flat Prisma-style columns (textFr, textBn, …). */
export function fromColumns<T extends Record<string, unknown>>(row: T, prefix: string): Localized {
  return {
    fr: String(row[`${prefix}Fr`] ?? ""),
    bn: (row[`${prefix}Bn`] as string | null) ?? null,
    en: (row[`${prefix}En`] as string | null) ?? null,
    ar: (row[`${prefix}Ar`] as string | null) ?? null,
    ps: (row[`${prefix}Ps`] as string | null) ?? null,
  };
}

export function toColumns(text: Localized, prefix: string): Record<string, string | null> {
  return {
    [`${prefix}Fr`]: text.fr,
    [`${prefix}Bn`]: text.bn ?? null,
    [`${prefix}En`]: text.en ?? null,
    [`${prefix}Ar`]: text.ar ?? null,
    [`${prefix}Ps`]: text.ps ?? null,
  };
}

export const LANG_LABELS: Record<Lang, { native: string; latin: string; flag: string }> = {
  fr: { native: "Français", latin: "French", flag: "🇫🇷" },
  bn: { native: "বাংলা", latin: "Bengali", flag: "🇧🇩" },
  en: { native: "English", latin: "English", flag: "🇬🇧" },
  ar: { native: "العربية", latin: "Arabic", flag: "🇸🇦" },
  ps: { native: "پښتو", latin: "Pashto", flag: "🇦🇫" },
};
