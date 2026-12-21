import type { TranslationKey } from "@civic/i18n";

export interface FaqItem {
  q: TranslationKey;
  a: TranslationKey;
}

export const FAQ_ITEMS: FaqItem[] = [
  { q: "landing.faqWhoQ", a: "landing.faqWhoA" },
  { q: "landing.faqFormatQ", a: "landing.faqFormatA" },
  { q: "landing.faqSameQ", a: "landing.faqSameA" },
  { q: "landing.faqRulesQ", a: "landing.faqRulesA" },
  { q: "landing.faqWhereQ", a: "landing.faqWhereA" },
];

export interface OfficialSource {
  labelKey: TranslationKey;
  href: string;
  bodyKey: TranslationKey;
}

export const OFFICIAL_SOURCES: OfficialSource[] = [
  {
    labelKey: "landing.sourceExam",
    href: "https://formation-civique.interieur.gouv.fr/examen-civique/",
    bodyKey: "resources.sourceExamBody",
  },
  {
    labelKey: "landing.sourceNaturalisation",
    href: "https://www.immigration.interieur.gouv.fr/Integration-et-Acces-a-la-nationalite/La-nationalite-francaise/Les-procedures-d-acces-a-la-nationalite-francaise",
    bodyKey: "resources.sourceNaturalisationBody",
  },
  {
    labelKey: "landing.sourceServicePublic",
    href: "https://www.service-public.fr/particuliers/vosdroits/F39426",
    bodyKey: "resources.sourceServicePublicBody",
  },
  {
    labelKey: "landing.sourceRegister",
    href: "https://www.lefrancaisdesaffaires.fr/candidat/examen-civique/inscription/",
    bodyKey: "resources.sourceRegisterBody",
  },
];

export const LEGIFRANCE_SOURCE: OfficialSource = {
  labelKey: "resources.sourceLegifrance",
  href: "https://www.legifrance.gouv.fr/",
  bodyKey: "resources.sourceLegifranceBody",
};
