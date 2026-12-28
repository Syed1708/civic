import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Check } from "lucide-react";
import { resolve } from "@civic/core";
import { getT } from "@/lib/i18n";
import { INTL_LOCALES } from "@/lib/premium-shared";
import {
  EXAM_SLUGS,
  getExamSlugInfo,
  isSeoLocale,
  localePath,
  localizedAlternates,
} from "@/lib/seo-locales";
import { getPublicAnswers, getPublicExamType } from "@/lib/public-content";
import { getSiteSettings } from "@/lib/site-settings";
import { publicPagesFromSettings } from "@/lib/public-pages";
import { LocalizedText } from "@/components/localized-text";
import { ReportQuestionButton } from "@/components/report-question-button";
import { SpeakButton } from "@/components/speak-button";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; exam: string }>;
}): Promise<Metadata> {
  const { lang, exam } = await params;
  const info = getExamSlugInfo(exam);
  if (!isSeoLocale(lang) || !info) return {};
  const site = await getSiteSettings();
  if (!publicPagesFromSettings(site).answers) return {};
  const t = getT(lang);
  const examType = await getPublicExamType(lang, info.slug);
  return {
    title: t("answers.heading", { exam: examType.label }),
    description: t("answers.subtitle"),
    alternates: localizedAlternates(lang, `/reponses/${info.slug}`),
  };
}

function questionAnchor(sourceRef: string | null, id: string) {
  const raw = sourceRef ?? id;
  return `q-${raw.replace(/[^a-zA-Z0-9]+/g, "-").toLowerCase()}`;
}

export default async function AnswersPage({
  params,
}: {
  params: Promise<{ lang: string; exam: string }>;
}) {
  const { lang, exam } = await params;
  const info = getExamSlugInfo(exam);
  if (!isSeoLocale(lang) || !info) notFound();
  const site = await getSiteSettings();
  const pages = publicPagesFromSettings(site);
  if (!pages.answers) notFound();
  const t = getT(lang);
  const num = new Intl.NumberFormat(INTL_LOCALES[lang]);
  const dateFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const [examType, answers, otherExams] = await Promise.all([
    getPublicExamType(lang, info.slug),
    getPublicAnswers(lang, info.slug),
    Promise.all(
      EXAM_SLUGS.filter((slug) => slug !== info.slug).map(async (slug) => ({
        slug,
        label: (await getPublicExamType(lang, slug)).label,
      })),
    ),
  ]);

  return (
    <div className="animate-in space-y-8">
      {pages.examGuide ? (
        <div>
          <Link
            href={localePath(lang, "/examen-civique")}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
          >
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t("examType.backToGuide")}
          </Link>
        </div>
      ) : null}

      <header className="max-w-3xl">
        <h1 className="text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("answers.heading", { exam: examType.label })}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("answers.subtitle")}
        </p>
        {info.code !== "NAT" ? (
          <p className="mt-2 text-sm leading-relaxed text-muted">
            {t("answers.coverageNote")}
          </p>
        ) : null}
        <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-bold text-muted">
          <span>
            {t("answersIndex.questionCount", { count: num.format(answers.total) })}
          </span>
          {answers.updatedAt ? (
            <span>{t("answers.updated", { date: dateFormatter.format(answers.updatedAt) })}</span>
          ) : null}
        </p>
      </header>

      {answers.total === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">{t("answers.empty")}</p>
      ) : (
        <>
          <nav aria-label={t("answers.themes")} className="flex flex-wrap gap-2">
            {answers.modules.map((module) => {
              const moduleCount = module.submodules.reduce(
                (sum, submodule) => sum + submodule.questions.length,
                0,
              );
              return (
                <a
                  key={module.code}
                  href={`#module-${module.code}`}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 text-xs font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                >
                  <span
                    className="size-2 rounded-full"
                    style={{ background: module.color ?? "var(--color-brand-600)" }}
                    aria-hidden
                  />
                  {module.label}
                  <span className="rounded-full bg-surface-strong px-1.5 text-[10px] font-bold text-muted">
                    {num.format(moduleCount)}
                  </span>
                </a>
              );
            })}
          </nav>

          {answers.modules.map((module) => {
            const moduleCount = module.submodules.reduce(
              (sum, submodule) => sum + submodule.questions.length,
              0,
            );
            return (
              <section
                key={module.code}
                id={`module-${module.code}`}
                className="scroll-mt-24 space-y-5"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className="size-3 shrink-0 rounded-full"
                    style={{ background: module.color ?? "var(--color-brand-600)" }}
                    aria-hidden
                  />
                  <h2 className="text-xl font-extrabold tracking-tight text-ink">
                    {module.label}
                  </h2>
                  <span className="rounded-full bg-surface-strong px-2 py-0.5 text-[11px] font-bold text-muted">
                    {num.format(moduleCount)}
                  </span>
                </div>

                {module.submodules.map((submodule) => (
                  <div key={submodule.code} className="space-y-3">
                    <h3 className="text-sm font-extrabold uppercase tracking-wide text-accent">
                      {submodule.label}
                    </h3>
                    <ol className="grid gap-3">
                      {submodule.questions.map((question) => (
                        <li
                          key={question.id}
                          id={questionAnchor(question.sourceRef, question.id)}
                          className="card scroll-mt-24 p-5"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <h4 className="min-w-0 flex-1">
                              <LocalizedText
                                text={question.text}
                                lang={lang}
                                primaryClassName="text-[15px] font-semibold text-ink leading-snug"
                                secondaryClassName="text-[13px] text-ink-soft leading-relaxed"
                              />
                            </h4>
                            <SpeakButton text={resolve(question.text, lang)} lang={lang} />
                          </div>

                          <div className="mt-3 rounded-xl bg-ok-50/70 px-3.5 py-2.5">
                            <p className="text-[11px] font-bold uppercase tracking-wide text-ok-700">
                              {t("answers.correctAnswer")}
                            </p>
                            <ul className="mt-1.5 grid gap-1">
                              {question.correctAnswers.map((answer, answerIndex) => (
                                <li key={answerIndex} className="flex items-start gap-2">
                                  <Check className="mt-0.5 size-4 shrink-0 text-ok-700" />
                                  <LocalizedText
                                    text={answer}
                                    lang={lang}
                                    primaryClassName="text-[14px] font-semibold text-ink leading-snug"
                                    secondaryClassName="text-[12px] text-ink-soft leading-relaxed"
                                  />
                                </li>
                              ))}
                            </ul>
                          </div>

                          {question.explanation.fr ? (
                            <div className="mt-2.5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                                  {t("exam.explanation")}
                                </p>
                                <SpeakButton
                                  text={resolve(question.explanation, lang)}
                                  lang={lang}
                                />
                              </div>
                              <LocalizedText
                                text={question.explanation}
                                lang={lang}
                                className="mt-0.5"
                                primaryClassName="text-[13px] font-medium text-ink-soft leading-relaxed"
                                secondaryClassName="text-[12px] text-ink-soft leading-relaxed"
                              />
                            </div>
                          ) : null}

                          <div className="mt-3 flex justify-end">
                            <ReportQuestionButton questionId={question.id} lang={lang} requireCaptcha />
                          </div>
                        </li>
                      ))}
                    </ol>
                  </div>
                ))}
              </section>
            );
          })}
        </>
      )}

      <section className="flex flex-wrap items-center gap-2 border-t border-line pt-6">
        {pages.examGuide ? (
          <Link
            href={localePath(lang, "/examen-civique")}
            className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
          >
            {t("answers.guideCta")}
          </Link>
        ) : null}
        {otherExams.map((other) => (
          <Link
            key={other.slug}
            href={localePath(lang, `/reponses/${other.slug}`)}
            className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
          >
            {other.label}
          </Link>
        ))}
        {pages.changelog ? (
          <Link
            href={localePath(lang, "/changelog")}
            className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
          >
            {t("nav.changelog")}
          </Link>
        ) : null}
      </section>
    </div>
  );
}
