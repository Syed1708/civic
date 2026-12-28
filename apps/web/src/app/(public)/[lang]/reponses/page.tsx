import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, BookOpen } from "lucide-react";
import { getT } from "@/lib/i18n";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { isSeoLocale, localePath, localizedAlternates } from "@/lib/seo-locales";
import { getPublicExamSummaries } from "@/lib/public-content";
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
  if (!isPublicPageEnabled(site, "answers")) return {};
  const t = getT(lang);
  return {
    title: t("answersIndex.title"),
    description: t("answersIndex.subtitle"),
    alternates: localizedAlternates(lang, "/reponses"),
  };
}

export default async function AnswersIndexPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSeoLocale(lang)) notFound();
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "answers")) notFound();
  const t = getT(lang);
  const num = new Intl.NumberFormat(INTL_LOCALES[lang]);
  const summaries = await getPublicExamSummaries(lang);

  return (
    <div className="animate-in space-y-8">
      <header className="max-w-3xl">
        <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-accent">
          <BookOpen className="size-5" />
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("answersIndex.title")}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("answersIndex.subtitle")}
        </p>
      </header>

      <ul className="grid gap-4 md:grid-cols-3">
        {summaries.map((summary) => (
          <li key={summary.slug} className="card lift flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <h2 className="text-base font-extrabold text-ink">{summary.label}</h2>
              <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-accent">
                {t("guide.levelLabel", { level: summary.minLevel })}
              </span>
            </div>
            <p className="mt-2 text-sm font-semibold text-muted">
              {t("answersIndex.questionCount", { count: num.format(summary.questionCount) })}
            </p>
            <Link
              href={localePath(lang, `/reponses/${summary.slug}`)}
              className="mt-4 inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
            >
              {t("answersIndex.open")}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          </li>
        ))}
      </ul>

      <p className="max-w-3xl text-xs leading-relaxed text-muted">{t("answersIndex.note")}</p>
    </div>
  );
}
