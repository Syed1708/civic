import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { getT } from "@/lib/i18n";
import {
  getExamSlugInfo,
  isSeoLocale,
  localePath,
  localizedAlternates,
} from "@/lib/seo-locales";
import { getPublicExamType, getPublicQuizQuestions } from "@/lib/public-content";
import { getSiteSettings } from "@/lib/site-settings";
import { isPublicPageEnabled } from "@/lib/public-pages";
import { ExamFacts } from "@/components/exam-facts";
import { PublicQuiz } from "@/components/public-quiz";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; exam: string }>;
}): Promise<Metadata> {
  const { lang, exam } = await params;
  const info = getExamSlugInfo(exam);
  if (!isSeoLocale(lang) || !info) return {};
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "examGuide")) return {};
  const t = getT(lang);
  const examType = await getPublicExamType(lang, info.slug);
  return {
    title: examType.label,
    description: t("examType.subtitle"),
    alternates: localizedAlternates(lang, `/examen-civique/${info.slug}`),
  };
}

export default async function ExamTypePage({
  params,
}: {
  params: Promise<{ lang: string; exam: string }>;
}) {
  const { lang, exam } = await params;
  const info = getExamSlugInfo(exam);
  if (!isSeoLocale(lang) || !info) notFound();
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "examGuide")) notFound();
  const t = getT(lang);

  const [examType, quizQuestions] = await Promise.all([
    getPublicExamType(lang, info.slug),
    getPublicQuizQuestions(lang, info.slug, 20),
  ]);

  return (
    <div className="animate-in space-y-8">
      <div>
        <Link
          href={localePath(lang, "/examen-civique")}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5 rtl:rotate-180" />
          {t("examType.backToGuide")}
        </Link>
      </div>

      <header className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-surface px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
          {t("guide.levelLabel", { level: examType.minLevel })}
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {examType.label}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("examType.subtitle")}
        </p>
      </header>

      <ExamFacts lang={lang} />

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-extrabold tracking-tight text-ink">
            {t("examType.quizTitle")}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
            {t("examType.quizIntro")}
          </p>
        </div>
        <PublicQuiz questions={quizQuestions} lang={lang} examSlug={info.slug} />
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={localePath(lang, `/reponses/${info.slug}`)}
          className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
        >
          {t("examType.answersCta")}
        </Link>
        <Link
          href="/register"
          className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
        >
          {t("examType.registerCta")}
          <ArrowRight className="size-4 rtl:rotate-180" />
        </Link>
      </div>
    </div>
  );
}
