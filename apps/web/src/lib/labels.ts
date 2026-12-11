import type { Lang } from "@civic/core";

interface LabelRow {
  labelFr: string;
  labelBn: string;
  labelEn: string;
  labelAr: string;
}

/** Pick the localized variant of a Prisma content row, falling back to French. */
export function pickLabel(lang: Lang, row: LabelRow): string {
  const map: Record<Lang, string | null> = {
    fr: row.labelFr,
    bn: row.labelBn,
    en: row.labelEn,
    ar: row.labelAr,
    ps: null,
  };
  const value = map[lang];
  return value && value.trim() ? value : row.labelFr;
}

export function pickText(lang: Lang, row: Record<string, string | null | undefined>): string {
  const value = row[lang];
  if (value && value.trim()) return value;
  return row.fr ?? "";
}
