import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, RotateCcw, X } from "lucide-react";
import { prisma } from "@civic/db";
import { PASS_RATIO, resolve } from "@civic/core";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { Bilingual } from "@/components/bilingual";
import { QuestionMedia } from "@/components/question-media";
import { ReportQuestionButton } from "@/components/report-question-button";
import { SpeakButton } from "@/components/speak-button";
import { getSettings } from "@/lib/settings";
import { Progress } from "@/components/ui/progress";
import { cn, formatPoints, percent } from "@/lib/utils";

function readPassRatio(config: unknown): number {
  if (config && typeof config === "object" && "passRatio" in config) {
    const ratio = (config as { passRatio?: unknown }).passRatio;
    if (typeof ratio === "number" && ratio > 0 && ratio <= 1) return ratio;
  }
  return PASS_RATIO;
}

function readMockTestNumber(config: unknown): number | null {
  if (config && typeof config === "object" && "mockTestNumber" in config) {
    const value = (config as { mockTestNumber?: unknown }).mockTestNumber;
    if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  }
  return null;
}

export default async function ResultPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await requireAuth();
  const { id } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const attempt = await prisma.attempt.findUnique({
    where: { id },
    include: {
      examType: true,
      answers: {
        include: {
          question: {
            include: { options: true, media: { orderBy: { position: "asc" } } },
          },
        },
      },
    },
  });

  if (!attempt || attempt.userId !== session.user.id) notFound();

  const settings = await getSettings(session.user.id, lang);
  const answers = [...attempt.answers].sort((a, b) => a.position - b.position);
  const score = attempt.score ?? 0;
  const total = attempt.total;
  const passRatio = readPassRatio(attempt.config);
  const mockTestNumber = readMockTestNumber(attempt.config);
  const contentSettings = mockTestNumber
    ? { questionLanguage: "fr" as const, showFrench: true, showTranslation: false }
    : settings;
  const passed = attempt.passed ?? (total > 0 && score / total >= passRatio);

  const byModule: Record<
    string,
    { label: string; correct: number; total: number; earned: number; points: number }
  > = {};

  const moduleRows = await prisma.attemptAnswer.findMany({
    where: { attemptId: id },
    include: {
      question: {
        include: {
          submodules: { include: { submodule: { include: { module: true } } } },
        },
      },
    },
  });

  for (const row of moduleRows) {
    const mod = row.question.submodules[0]?.submodule.module;
    if (!mod) continue;
    const label = pickLabel(lang, mod);
    byModule[label] ??= { label, correct: 0, total: 0, earned: 0, points: 0 };
    byModule[label].total++;
    byModule[label].points += row.weight ?? 1;
    byModule[label].earned += row.points ?? (row.isCorrect ? 1 : 0);
    if (row.isCorrect) byModule[label].correct++;
  }

  return (
    <div className="animate-in space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] xl:items-start">
      <section
        className={cn(
          "card overflow-hidden",
          passed ? "border-ok-500/40" : "border-bad-500/40",
        )}
      >
        <div
          className={cn(
            "px-6 py-8 text-center",
            passed
              ? "bg-[linear-gradient(135deg,var(--color-ok-50),var(--color-surface))]"
              : "bg-[linear-gradient(135deg,var(--color-bad-50),var(--color-surface))]",
          )}
        >
          <span
            className={cn(
              "mx-auto grid size-16 place-items-center rounded-full",
              passed ? "bg-ok-600 text-white" : "bg-bad-600 text-white",
            )}
          >
            {passed ? <Check className="size-8" /> : <X className="size-8" />}
          </span>

          {mockTestNumber ? (
            <p className="mt-4 text-sm font-extrabold text-ink">
              {t("exam.mockNumber", { number: mockTestNumber })}
            </p>
          ) : null}
          <p
            className={cn(
              "text-xs font-bold uppercase tracking-wider text-muted",
              mockTestNumber ? "mt-1" : "mt-4",
            )}
          >
            {t("exam.score")}
          </p>
          <p className="mt-1 font-display text-5xl font-semibold tracking-tight text-ink">
            {formatPoints(score)}
            <span className="text-2xl font-bold text-muted">/{formatPoints(total)}</span>
          </p>
          <p className={cn("mt-1 text-sm font-bold", passed ? "text-ok-700" : "text-bad-700")}>
            {passed ? t("exam.passed") : t("exam.failed")}
          </p>
          <p className="mt-1 text-xs text-muted">
            {passed
              ? t("exam.passHintOk")
              : t("exam.passHint", { percent: Math.round(passRatio * 100) })}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5 border-t border-line p-4">
          <Link
            href="/exam"
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
          >
            <RotateCcw className="size-3.5" />
            {t("exam.newExam")}
          </Link>
          <Link
            href="/dashboard"
            className="inline-flex h-10 flex-1 items-center justify-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
          >
            {t("nav.dashboard")}
          </Link>
        </div>
      </section>

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">
          {t("exam.breakdown")}
        </h2>
        <ul className="divide-y divide-line">
          {Object.values(byModule).map((row) => {
            const pct = percent(row.earned, row.points);
            return (
              <li key={row.label} className="px-5 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold text-ink">{row.label}</span>
                  <span className="shrink-0 text-xs font-bold text-muted">
                    {formatPoints(row.earned)}/{formatPoints(row.points)}
                  </span>
                </div>
                <Progress
                  value={pct}
                  className="mt-1.5"
                  tone={pct >= 80 ? "ok" : pct >= 50 ? "brand" : "bad"}
                />
              </li>
            );
          })}
        </ul>
      </section>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-bold text-ink">{t("exam.review")}</h2>

        <div className="grid gap-3 xl:grid-cols-2">
        {answers.map((answer, index) => {
          const question = answer.question;
          const correctOptions = question.options.filter((o) => o.isCorrect);
          const storedIds = Array.isArray(answer.optionIds)
            ? (answer.optionIds as string[])
            : [];
          const chosenIds =
            storedIds.length > 0 ? storedIds : answer.optionId ? [answer.optionId] : [];
          const chosenOptions = question.options.filter((o) => chosenIds.includes(o.id));
          const media = question.media.map((asset) => ({
            id: asset.id,
            kind: asset.kind,
            url: asset.url,
            mimeType: asset.mimeType,
            alt: {
              fr: asset.altFr ?? "",
              bn: asset.altBn,
              en: asset.altEn,
              ar: asset.altAr,
              ps: asset.altPs,
            },
            text: {
              fr: asset.textFr ?? "",
              bn: asset.textBn,
              en: asset.textEn,
              ar: asset.textAr,
              ps: asset.textPs,
            },
          }));

          return (
            <article key={answer.id} className="card overflow-hidden">
              <div className="flex items-start gap-3 border-b border-line px-5 py-3.5">
                <span
                  className={cn(
                    "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md text-[11px] font-bold text-white",
                    answer.isCorrect ? "bg-ok-600" : "bg-bad-600",
                  )}
                >
                  {answer.isCorrect ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                </span>
                <div className="min-w-0 flex-1">
                  <span className="text-[10px] font-semibold uppercase tracking-wide text-muted">
                    {index + 1}
                  </span>
                  <Bilingual
                    text={{
                      fr: question.textFr,
                      bn: question.textBn,
                      en: question.textEn,
                      ar: question.textAr,
                      ps: question.textPs,
                    }}
                    lang={contentSettings.questionLanguage}
                    showFrench={contentSettings.showFrench}
                    showTranslation={contentSettings.showTranslation}
                    size="md"
                  />
                  <QuestionMedia media={media} lang={contentSettings.questionLanguage} />
                </div>
                <SpeakButton
                  text={resolve(
                    {
                      fr: question.textFr,
                      bn: question.textBn,
                      en: question.textEn,
                      ar: question.textAr,
                      ps: question.textPs,
                    },
                    contentSettings.questionLanguage,
                  )}
                  lang={contentSettings.questionLanguage}
                />
              </div>

              <div className="space-y-2 px-5 py-3.5 text-sm">
                <div className="flex items-start gap-2">
                  <span className="shrink-0 text-xs font-bold text-ok-700">
                    {t("exam.correctAnswer")}:
                  </span>
                  <div className="flex flex-col gap-0.5">
                    {correctOptions.map((option) => (
                      <Bilingual
                        key={option.id}
                        text={{
                          fr: option.textFr,
                          bn: option.textBn,
                          en: option.textEn,
                          ar: option.textAr,
                          ps: option.textPs,
                        }}
                        lang={contentSettings.questionLanguage}
                        showFrench={contentSettings.showFrench}
                        showTranslation={contentSettings.showTranslation}
                        size="sm"
                      />
                    ))}
                  </div>
                </div>

                {!answer.isCorrect ? (
                  <div className="flex items-start gap-2">
                    <span className="shrink-0 text-xs font-bold text-bad-700">
                      {t("exam.yourAnswer")}:
                    </span>
                    {chosenOptions.length > 0 ? (
                      <div className="flex flex-col gap-0.5">
                        {chosenOptions.map((option) => (
                          <Bilingual
                            key={option.id}
                            text={{
                              fr: option.textFr,
                              bn: option.textBn,
                              en: option.textEn,
                              ar: option.textAr,
                              ps: option.textPs,
                            }}
                            lang={contentSettings.questionLanguage}
                            showFrench={contentSettings.showFrench}
                            showTranslation={contentSettings.showTranslation}
                            size="sm"
                          />
                        ))}
                      </div>
                    ) : (
                      <span className="text-xs italic text-muted">{t("exam.unanswered")}</span>
                    )}
                  </div>
                ) : null}

                {question.explanationFr ? (
                  <div className="mt-1 rounded-lg bg-brand-50/60 px-3 py-2">
                    <div className="mb-1 flex items-center justify-between gap-2">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-accent">
                        {t("exam.explanation")}
                      </p>
                      <SpeakButton
                        text={resolve(
                          {
                            fr: question.explanationFr,
                            bn: question.explanationBn,
                            en: question.explanationEn,
                            ar: question.explanationAr,
                            ps: question.explanationPs,
                          },
                          contentSettings.questionLanguage,
                        )}
                        lang={contentSettings.questionLanguage}
                      />
                    </div>
                    <Bilingual
                      text={{
                        fr: question.explanationFr,
                        bn: question.explanationBn,
                        en: question.explanationEn,
                        ar: question.explanationAr,
                        ps: question.explanationPs,
                      }}
                      lang={contentSettings.questionLanguage}
                      showFrench={contentSettings.showFrench}
                      showTranslation={contentSettings.showTranslation}
                      size="sm"
                    />
                  </div>
                ) : null}
              </div>

              <div className="flex justify-end border-t border-line px-5 py-2.5">
                <ReportQuestionButton questionId={question.id} lang={lang} />
              </div>
            </article>
          );
        })}
        </div>
      </section>
    </div>
  );
}
