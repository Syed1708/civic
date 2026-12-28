"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, ChevronRight, RotateCcw, X } from "lucide-react";
import type { Lang } from "@civic/core";
import { LocalizedText } from "@/components/localized-text";
import { QuestionMedia } from "@/components/question-media";
import { Progress } from "@/components/ui/progress";
import { getT } from "@/lib/i18n";
import { localePath, type ExamSlug } from "@/lib/seo-locales";
import type {
  PublicQuizQuestion,
  PublicQuizScoreResponse,
} from "@/lib/public-quiz-shared";
import { cn, percent } from "@/lib/utils";

export function PublicQuiz({
  questions,
  lang,
  examSlug,
}: {
  questions: PublicQuizQuestion[];
  lang: Lang;
  examSlug: ExamSlug;
}) {
  const t = getT(lang);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [result, setResult] = useState<PublicQuizScoreResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const total = questions.length;

  if (total === 0) {
    return (
      <div className="card p-8 text-center text-sm text-muted">{t("answers.empty")}</div>
    );
  }

  const question = questions[Math.min(index, total - 1)];
  const selected = answers[question.id] ?? [];
  const isMulti = question.type === "MULTIPLE_CHOICE";

  function selectOption(optionId: string) {
    if (result) return;
    setAnswers((prev) => {
      const current = prev[question.id] ?? [];
      if (!isMulti) return { ...prev, [question.id]: [optionId] };
      return {
        ...prev,
        [question.id]: current.includes(optionId)
          ? current.filter((id) => id !== optionId)
          : [...current, optionId],
      };
    });
  }

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    const completeAnswers: Record<string, string[]> = {};
    for (const item of questions) {
      completeAnswers[item.id] = answers[item.id] ?? [];
    }
    try {
      const response = await fetch("/api/public/quiz/score", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ exam: examSlug, lang, answers: completeAnswers }),
      });
      if (!response.ok) throw new Error("score_failed");
      const data = (await response.json()) as PublicQuizScoreResponse;
      setResult(data);
    } catch {
      setError(t("publicQuiz.error"));
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    setAnswers({});
    setResult(null);
    setIndex(0);
    setError(null);
  }

  if (result) {
    const pct = percent(result.correct, result.total);
    const passed = pct >= 80;

    return (
      <div className="space-y-4">
        <div className="card p-6 text-center">
          <span
            className={cn(
              "mx-auto grid size-16 place-items-center rounded-full",
              passed ? "bg-ok-50 text-ok-700" : "bg-brand-50 text-accent",
            )}
          >
            {passed ? <Check className="size-8" /> : <RotateCcw className="size-7" />}
          </span>
          <p className="mt-4 text-[11px] font-bold uppercase tracking-wide text-muted">
            {t("publicQuiz.scoreLabel")}
          </p>
          <h3 className="mt-1 text-2xl font-extrabold tracking-tight text-ink">
            {t("publicQuiz.scoreValue", { correct: result.correct, total: result.total })}
          </h3>
          <p className="mt-1 text-sm font-semibold text-muted">{pct}%</p>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-muted">
            {t("publicQuiz.resultHint")}
          </p>

          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <button
              type="button"
              onClick={reset}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
            >
              <RotateCcw className="size-4" />
              {t("publicQuiz.retry")}
            </button>
            <Link
              href={localePath(lang, `/reponses/${examSlug}`)}
              className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
            >
              {t("examType.answersCta")}
            </Link>
            <Link
              href="/register"
              className="inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
            >
              {t("examType.registerCta")}
            </Link>
          </div>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h3 className="text-sm font-bold text-ink">{t("publicQuiz.correctionTitle")}</h3>
          </div>
          <ol className="divide-y divide-line">
            {questions.map((item, itemIndex) => {
              const outcome = result.results[item.id];
              const chosen = answers[item.id] ?? [];
              return (
                <li key={item.id} className="px-5 py-4">
                  <div className="flex items-start gap-3">
                    <span
                      className={cn(
                        "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold",
                        outcome?.correct
                          ? "border-ok-600 bg-ok-600 text-white"
                          : "border-bad-600 bg-bad-600 text-white",
                      )}
                    >
                      {outcome?.correct ? <Check className="size-3.5" /> : <X className="size-3.5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                        {itemIndex + 1}.
                      </p>
                      <LocalizedText
                        text={item.text}
                        lang={lang}
                        primaryClassName="text-[15px] font-semibold text-ink leading-snug"
                        secondaryClassName="text-[13px] text-ink-soft leading-relaxed"
                      />
                      <ul className="mt-2.5 grid gap-1.5">
                        {item.options.map((option) => {
                          const isCorrect =
                            outcome?.correctOptionIds.includes(option.id) ?? false;
                          const isChosen = chosen.includes(option.id);
                          return (
                            <li
                              key={option.id}
                              className={cn(
                                "flex items-start gap-2 rounded-lg px-2.5 py-1.5",
                                isCorrect
                                  ? "bg-ok-50"
                                  : isChosen
                                    ? "bg-bad-50"
                                    : "bg-transparent",
                              )}
                            >
                              <span className="mt-0.5 grid size-4 shrink-0 place-items-center">
                                {isCorrect ? (
                                  <Check className="size-4 text-ok-700" />
                                ) : isChosen ? (
                                  <X className="size-4 text-bad-700" />
                                ) : (
                                  <span className="text-[10px] font-bold text-muted">
                                    {String.fromCharCode(96 + option.ord)}
                                  </span>
                                )}
                              </span>
                              <LocalizedText
                                text={option.text}
                                lang={lang}
                                primaryClassName="text-[13px] font-medium text-ink leading-snug"
                                secondaryClassName="text-[12px] text-ink-soft leading-relaxed"
                              />
                            </li>
                          );
                        })}
                      </ul>
                      {outcome?.explanation &&
                      (outcome.explanation.fr || outcome.explanation[lang]) ? (
                        <div className="mt-3 rounded-xl bg-surface-muted px-3.5 py-2.5">
                          <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
                            {t("exam.explanation")}
                          </p>
                          <div className="mt-1">
                            <LocalizedText
                              text={outcome.explanation}
                              lang={lang}
                              primaryClassName="text-[13px] font-medium text-ink leading-relaxed"
                              secondaryClassName="text-[12px] text-ink-soft leading-relaxed"
                            />
                          </div>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center gap-3">
        <Progress value={index + 1} max={total} className="flex-1" />
        <span className="shrink-0 text-xs font-bold text-muted">
          {t("publicQuiz.progress", { current: index + 1, total })}
        </span>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <LocalizedText
            text={question.text}
            lang={lang}
            primaryClassName="text-lg sm:text-xl font-semibold text-ink leading-snug"
            secondaryClassName="text-sm text-ink-soft leading-relaxed"
          />
          <QuestionMedia media={question.media} lang={lang} />
          {isMulti ? (
            <p className="mt-2 text-[11px] text-muted">{t("train.multiHint")}</p>
          ) : null}
        </div>

        <ul className="grid gap-2.5 p-4">
          {question.options.map((option) => {
            const chosen = selected.includes(option.id);
            return (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => selectOption(option.id)}
                  aria-pressed={chosen}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-start transition-all",
                    chosen
                      ? "border-accent bg-brand-50"
                      : "border-line bg-surface hover:border-brand-300 hover:bg-brand-50",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold",
                      chosen
                        ? "border-primary bg-primary text-white"
                        : "border-line-strong text-muted",
                    )}
                  >
                    {chosen ? <Check className="size-3.5" /> : String.fromCharCode(96 + option.ord)}
                  </span>
                  <LocalizedText
                    text={option.text}
                    lang={lang}
                    primaryClassName="text-sm font-medium text-ink leading-snug"
                    secondaryClassName="text-[12px] text-ink-soft leading-relaxed"
                  />
                </button>
              </li>
            );
          })}
        </ul>

        {error ? (
          <p className="border-t border-line px-5 py-3 text-sm font-semibold text-bad-700">
            {error}
          </p>
        ) : null}

        <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
          <button
            type="button"
            onClick={() => setIndex((value) => Math.max(0, value - 1))}
            disabled={index === 0 || busy}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="size-4 rtl:rotate-180" />
            {t("publicQuiz.previous")}
          </button>

          {index + 1 < total ? (
            <button
              type="button"
              onClick={() => setIndex((value) => Math.min(total - 1, value + 1))}
              disabled={busy}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("publicQuiz.next")}
              <ChevronRight className="size-4 rtl:rotate-180" />
            </button>
          ) : (
            <button
              type="button"
              onClick={submit}
              disabled={busy}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {busy ? t("publicQuiz.sending") : t("publicQuiz.submit")}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
