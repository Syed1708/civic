import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getT } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/site-settings";
import { publicPagesFromSettings } from "@/lib/public-pages";
import { isSeoLocale, localePath, localizedAlternates } from "@/lib/seo-locales";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isSeoLocale(lang)) return {};
  const site = await getSiteSettings();
  if (!publicPagesFromSettings(site).about) return {};
  const t = getT(lang);
  return {
    title: t("about.title"),
    description: t("about.intro"),
    alternates: localizedAlternates(lang, "/a-propos"),
  };
}

export default async function AboutPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSeoLocale(lang)) notFound();
  const site = await getSiteSettings();
  const pages = publicPagesFromSettings(site);
  if (!pages.about) notFound();
  const t = getT(lang);

  const sections = [
    { title: t("about.missionTitle"), body: t("about.missionBody") },
    { title: t("about.independenceTitle"), body: t("about.independenceBody") },
    { title: t("about.contentTitle"), body: t("about.contentBody") },
  ];

  return (
    <div className="animate-in space-y-8">
      <header className="max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("about.title")}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("about.intro")}
        </p>
      </header>

      <div className="grid max-w-3xl gap-4">
        {sections.map((section) => (
          <section key={section.title} className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">{section.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{section.body}</p>
          </section>
        ))}
      </div>

      {pages.examGuide || pages.answers ? (
        <div className="flex flex-wrap items-center gap-2">
          {pages.examGuide ? (
            <Link
              href={localePath(lang, "/examen-civique")}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
            >
              {t("guide.openExam")}
              <ArrowRight className="size-4 rtl:rotate-180" />
            </Link>
          ) : null}
          {pages.answers ? (
            <Link
              href={localePath(lang, "/reponses")}
              className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
            >
              {t("nav.answers")}
            </Link>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
