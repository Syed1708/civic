import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { getT } from "@/lib/i18n";
import { isSeoLocale, localizedAlternates } from "@/lib/seo-locales";
import { LEGIFRANCE_SOURCE, OFFICIAL_SOURCES } from "@/lib/public-faq";
import { getSiteSettings } from "@/lib/site-settings";
import { isPublicPageEnabled } from "@/lib/public-pages";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isSeoLocale(lang)) return {};
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "resources")) return {};
  const t = getT(lang);
  return {
    title: t("resources.title"),
    description: t("resources.subtitle"),
    alternates: localizedAlternates(lang, "/ressources"),
  };
}

export default async function ResourcesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSeoLocale(lang)) notFound();
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "resources")) notFound();
  const t = getT(lang);
  const sources = [...OFFICIAL_SOURCES, LEGIFRANCE_SOURCE];

  return (
    <div className="animate-in space-y-8">
      <header className="max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("resources.title")}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("resources.subtitle")}
        </p>
      </header>

      <ul className="grid gap-3 sm:grid-cols-2">
        {sources.map((source) => (
          <li key={source.href}>
            <a
              href={source.href}
              target="_blank"
              rel="noreferrer"
              className="card lift flex h-full flex-col gap-2 p-5"
            >
              <span className="flex items-start justify-between gap-3 text-sm font-extrabold text-ink">
                <span>{t(source.labelKey)}</span>
                <ExternalLink className="mt-0.5 size-4 shrink-0 text-accent" />
              </span>
              <span className="text-xs leading-relaxed text-muted">{t(source.bodyKey)}</span>
            </a>
          </li>
        ))}
      </ul>

      <p className="max-w-3xl text-xs leading-relaxed text-muted">{t("landing.disclaimer")}</p>
    </div>
  );
}
