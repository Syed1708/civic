"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, RotateCcw, X } from "lucide-react";
import { gradeAnswer, resolve } from "@civic/core";
import type { ExamQuestion, Lang, LanguageSettings } from "@civic/core";
import { Bilingual } from "@/components/bilingual";
import { QuestionMedia } from "@/components/question-media";
import { ReportQuestionButton } from "@/components/report-question-button";
import { SpeakButton } from "@/components/speak-button";
import { useLang } from "@/components/language-provider";
import { Progress } from "@/components/ui/progress";
import { cn, percent } from "@/lib/utils";

export function PracticeRunner({
  questions,
  lang,
  settings,
  backHref,
  canPersist,
}: {
  questions: ExamQuestion[];
  lang: Lang;
  settings: LanguageSettings;
  backHref: string;
  canPersist: boolean;
}) {
  const { t } = useLang();
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Record<string, string[]>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const question = questions[index];
  const chosen = question ? selected[question.id] ?? [] : [];
  const isRevealed = question ? Boolean(revealed[question.id]) : false;
  const isMulti = question?.type === "MULTIPLE_CHOICE";

  const answeredCount = useMemo(() => Object.keys(revealed).length, [revealed]);
  const correctCount = useMemo(
    () => questions.filter((q) => gradeAnswer(q, selected[q.id] ?? [])).length,
    [questions, selected],
  );

  if (!question && !done) {
    return (
      <div className="card p-8 text-center text-sm text-muted">{`—`}</div>
    );
  }

  if (done) {
    const pct = percent(correctCount, questions.length);
    return (
      <div className="card animate-in w-full p-8 text-center">
        <span
          className={cn(
            "mx-auto grid size-16 place-items-center rounded-full",
            pct >= 80 ? "bg-ok-50 text-ok-700" : "bg-brand-50 text-accent",
          )}
        >
          {pct >= 80 ? <Check className="size-8" /> : <RotateCcw className="size-7" />}
        </span>
        <h2 className="mt-4 text-xl font-extrabold text-ink">
          {correctCount} / {questions.length}
        </h2>
        <p className="mt-1 text-sm text-muted">{pct}%</p>

        <div className="mt-6 grid gap-2.5">
          <button
            type="button"
            onClick={() => {
              setIndex(0);
              setSelected({});
              setRevealed({});
              setDone(false);
            }}
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-surface text-sm font-bold text-ink hover:border-brand-300"
          >
            <RotateCcw className="size-4" />
            {t("train.restart")}
          </button>
          <Link
            href={backHref}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-primary text-sm font-bold text-white hover:bg-primary-hover"
          >
            {t("exam.finish")}
          </Link>
        </div>
      </div>
    );
  }

  async function reveal(optionIds: string[]) {
    if (busy || isRevealed || !question) return;
    setBusy(true);

    setSelected((prev) => ({ ...prev, [question.id]: optionIds }));
    setRevealed((prev) => ({ ...prev, [question.id]: true }));

    if (canPersist) {
      try {
        await fetch("/api/practice/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: question.id,
            optionIds,
          }),
        });
      } catch {
        // Practice still works offline; progress sync is best-effort.
      }
    }
    setBusy(false);
  }

  function toggleOption(optionId: string) {
    if (!question || isRevealed || busy) return;
    if (!isMulti) {
      void reveal([optionId]);
      return;
    }
    setSelected((prev) => {
      const current = prev[question.id] ?? [];
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [question.id]: next };
    });
  }

  function next() {
    if (index + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center gap-3">
        <Progress value={answeredCount} max={questions.length} className="flex-1" />
        <span className="shrink-0 text-xs font-bold text-muted">
          {index + 1} / {questions.length}
        </span>
      </div>

      <div className="card overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <Bilingual
            text={question.text}
            lang={settings.questionLanguage}
            showFrench={settings.showFrench}
            showTranslation={settings.showTranslation}
            size="lg"
          />
          <QuestionMedia media={question.media} lang={settings.questionLanguage} />
          <div className="mt-3 flex items-center justify-between gap-2">
            <SpeakButton
              text={resolve(question.text, settings.questionLanguage)}
              lang={settings.questionLanguage}
            />
            <ReportQuestionButton questionId={question.id} lang={lang} />
          </div>
        </div>

        <ul className="grid gap-2.5 p-4">
          {question.options.map((option) => {
            const isChosen = chosen.includes(option.id);
            const showCorrect = isRevealed && option.isCorrect;
            const showWrong = isRevealed && isChosen && !option.isCorrect;

            return (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => toggleOption(option.id)}
                  disabled={isRevealed || busy}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all",
                    !isRevealed && "border-line bg-surface hover:border-brand-300 hover:bg-brand-50",
                    !isRevealed && isChosen && "border-accent bg-brand-50",
                    showCorrect && "border-ok-500 bg-ok-50",
                    showWrong && "border-bad-500 bg-bad-50",
                    isRevealed && !showCorrect && !showWrong && "border-line bg-surface opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold",
                      showCorrect && "border-ok-600 bg-ok-600 text-white",
                      showWrong && "border-bad-600 bg-bad-600 text-white",
                      !showCorrect && !showWrong && isChosen && "border-primary bg-primary text-white",
                      !showCorrect && !showWrong && !isChosen && "border-line-strong text-muted",
                    )}
                  >
                    {showCorrect ? (
                      <Check className="size-3.5" />
                    ) : showWrong ? (
                      <X className="size-3.5" />
                    ) : (
                      String.fromCharCode(96 + option.ord)
                    )}
                  </span>

                  <Bilingual
                    text={option.text}
                    lang={settings.questionLanguage}
                    showFrench={settings.showFrench}
                    showTranslation={settings.showTranslation}
                    size="sm"
                  />
                </button>
              </li>
            );
          })}
        </ul>

        {isMulti && !isRevealed ? (
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
            <p className="text-[11px] text-muted">{t("train.multiHint")}</p>
            <button
              type="button"
              onClick={() => reveal(chosen)}
              disabled={busy || chosen.length === 0}
              className="inline-flex h-10 items-center justify-center rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {t("exam.validate")}
            </button>
          </div>
        ) : null}

        {isRevealed ? (
          <div className="border-t border-line bg-surface-muted/60 px-5 py-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-wide text-accent">
                {t("exam.explanation")}
              </p>
              <SpeakButton
                text={resolve(question.explanation, settings.questionLanguage)}
                lang={settings.questionLanguage}
              />
            </div>
            <div className="mt-1.5">
              <Bilingual
                text={question.explanation}
                lang={settings.questionLanguage}
                showFrench={settings.showFrench}
                showTranslation={settings.showTranslation}
                size="sm"
              />
            </div>

            <button
              type="button"
              onClick={next}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
            >
              {index + 1 >= questions.length
                ? t("train.finishSession")
                : t("train.nextQuestion")}
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
