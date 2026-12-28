import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { History } from "lucide-react";
import { prisma } from "@civic/db";
import { getT } from "@/lib/i18n";
import { pickText } from "@/lib/labels";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { isSeoLocale, localizedAlternates } from "@/lib/seo-locales";
import { getSiteSettings } from "@/lib/site-settings";
import { isPublicPageEnabled } from "@/lib/public-pages";
import { Badge } from "@/components/ui/badge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isSeoLocale(lang)) return {};
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "changelog")) return {};
  const t = getT(lang);
  return {
    title: t("changelog.title"),
    description: t("changelog.subtitle"),
    alternates: localizedAlternates(lang, "/changelog"),
  };
}

export default async function ChangelogPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSeoLocale(lang)) notFound();
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "changelog")) notFound();
  const t = getT(lang);
  const dateFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const entries = await prisma.changelog.findMany({ orderBy: { publishedAt: "desc" } });

  return (
    <div className="animate-in space-y-8">
      <header className="max-w-3xl">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-accent">
          <History className="size-5" />
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("changelog.title")}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("changelog.subtitle")}
        </p>
      </header>

      {entries.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">{t("changelog.empty")}</p>
      ) : (
        <ol className="grid gap-4">
          {entries.map((entry) => (
            <li key={entry.id} className="card p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand" className="font-mono text-[11px]">
                  {entry.version}
                </Badge>
                <span className="text-xs font-semibold text-muted">
                  {t("changelog.published", { date: dateFormatter.format(entry.publishedAt) })}
                </span>
              </div>
              <h2 className="mt-3 text-xl font-extrabold tracking-tight text-ink">
                {pickText(lang, {
                  fr: entry.titleFr,
                  bn: entry.titleBn,
                  en: entry.titleEn,
                  ar: entry.titleAr,
                })}
              </h2>
              <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                {pickText(lang, {
                  fr: entry.bodyFr,
                  bn: entry.bodyBn,
                  en: entry.bodyEn,
                  ar: entry.bodyAr,
                })}
              </p>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
