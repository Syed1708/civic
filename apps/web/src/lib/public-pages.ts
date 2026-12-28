import type { SiteSettings } from "@/lib/site-settings";

export const PUBLIC_PAGE_KEYS = [
  "examGuide",
  "answers",
  "resources",
  "organismes",
  "about",
  "changelog",
] as const;

export type PublicPageKey = (typeof PUBLIC_PAGE_KEYS)[number];
export type PublicPages = Record<PublicPageKey, boolean>;

export const ALL_PUBLIC_PAGES: PublicPages = {
  examGuide: true,
  answers: true,
  resources: true,
  organismes: true,
  about: true,
  changelog: true,
};

export function publicPagesFromSettings(site: SiteSettings): PublicPages {
  return {
    examGuide: site.pageExamGuideEnabled,
    answers: site.pageAnswersEnabled,
    resources: site.pageResourcesEnabled,
    organismes: site.pageOrganismesEnabled,
    about: site.pageAboutEnabled,
    changelog: site.pageChangelogEnabled,
  };
}

export function isPublicPageEnabled(site: SiteSettings, key: PublicPageKey): boolean {
  return publicPagesFromSettings(site)[key];
}
