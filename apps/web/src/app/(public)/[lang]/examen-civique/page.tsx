import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  BookMarked,
  Check,
  ChevronDown,
  HelpCircle,
  Layers,
  ShieldCheck,
} from "lucide-react";
import { EXAM_SLUGS, isSeoLocale, localePath, localizedAlternates } from "@/lib/seo-locales";
import { getT } from "@/lib/i18n";
import { getPublicExamType } from "@/lib/public-content";
import { getSiteSettings } from "@/lib/site-settings";
import { publicPagesFromSettings } from "@/lib/public-pages";
import { FAQ_ITEMS } from "@/lib/public-faq";
import { ExamFacts } from "@/components/exam-facts";
import { LandingCopy } from "@/components/landing-copy";

const RULES = [
  "guide.ruleOneAnswer",
  "guide.ruleSkip",
  "guide.ruleNoBack",
  "guide.ruleNoNegative",
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isSeoLocale(lang)) return {};
  const site = await getSiteSettings();
  if (!publicPagesFromSettings(site).examGuide) return {};
  const t = getT(lang);
  return {
    title: t("guide.title"),
    description: t("guide.subtitle"),
    alternates: localizedAlternates(lang, "/examen-civique"),
  };
}

export default async function ExamGuidePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSeoLocale(lang)) notFound();
  const site = await getSiteSettings();
  const pages = publicPagesFromSettings(site);
  if (!pages.examGuide) notFound();
  const t = getT(lang);

  const examTypes = await Promise.all(
    EXAM_SLUGS.map((slug) => getPublicExamType(lang, slug)),
  );

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: t(item.q),
      acceptedAnswer: { "@type": "Answer", text: t(item.a) },
    })),
  };

  return (
    <div className="animate-in space-y-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />

      <header className="max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("guide.title")}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("guide.subtitle")}
        </p>
      </header>

      <ExamFacts lang={lang} full />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)] lg:items-start">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                <ShieldCheck className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold tracking-tight text-ink">
                  {t("guide.rulesTitle")}
                </h2>
                <ul className="mt-3 grid gap-2.5">
                  {RULES.map((key) => (
                    <li
                      key={key}
                      className="flex items-start gap-2 text-sm leading-relaxed text-ink-soft"
                    >
                      <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                      <span>{t(key)}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                <Layers className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold tracking-tight text-ink">
                  {t("guide.levelsTitle")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  {t("guide.levelsBody")}
                </p>
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-start gap-3 border-b border-line px-5 py-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                <HelpCircle className="size-5" />
              </span>
              <h2 className="text-lg font-extrabold tracking-tight text-ink">
                {t("landing.faqTitle")}
              </h2>
            </div>
            <div className="divide-y divide-line">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
                    <span>{t(item.q)}</span>
                    <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{t(item.a)}</p>
                </details>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-6">
          <LandingCopy lang={lang} />

          <section className="space-y-3">
            <div>
              <h2 className="text-xl font-extrabold tracking-tight text-ink">
                {t("guide.examTypesTitle")}
              </h2>
              <p className="mt-1 text-sm leading-relaxed text-muted">
                {t("guide.examTypesBody")}
              </p>
            </div>
            <ul className="grid gap-3">
              {examTypes.map((examType) => (
                <li key={examType.slug} className="card lift p-4">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-base font-extrabold text-ink">{examType.label}</h3>
                    <span className="shrink-0 rounded-full bg-brand-50 px-2.5 py-0.5 text-[11px] font-bold text-accent">
                      {t("guide.levelLabel", { level: examType.minLevel })}
                    </span>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Link
                      href={localePath(lang, `/examen-civique/${examType.slug}`)}
                      className="inline-flex h-9 items-center gap-1 rounded-lg bg-primary px-3 text-xs font-bold text-white hover:bg-primary-hover"
                    >
                      {t("guide.openExam")}
                      <ArrowRight className="size-3.5 rtl:rotate-180" />
                    </Link>
                    {pages.answers ? (
                      <Link
                        href={localePath(lang, `/reponses/${examType.slug}`)}
                        className="inline-flex h-9 items-center rounded-lg border border-line bg-surface px-3 text-xs font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                      >
                        {t("guide.openAnswers")}
                      </Link>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {pages.resources ? (
            <Link
              href={localePath(lang, "/ressources")}
              className="card lift flex items-center justify-between gap-3 p-4 text-sm font-bold text-ink"
            >
              <span className="flex items-center gap-2">
                <BookMarked className="size-4 text-accent" />
                {t("guide.resourcesCta")}
              </span>
              <ArrowRight className="size-4 shrink-0 text-accent rtl:rotate-180" />
            </Link>
          ) : null}
        </div>
      </div>
    </div>
  );
}
