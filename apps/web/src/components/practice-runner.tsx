"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Check, ChevronRight, RotateCcw, X } from "lucide-react";
import type { ExamQuestion, Lang, LanguageSettings } from "@civic/core";
import { Bilingual } from "@/components/bilingual";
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
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const question = questions[index];
  const chosen = question ? selected[question.id] : undefined;
  const isRevealed = question ? Boolean(revealed[question.id]) : false;

  const answeredCount = useMemo(() => Object.keys(revealed).length, [revealed]);
  const correctCount = useMemo(
    () =>
      questions.filter((q) => {
        const pick = selected[q.id];
        return pick && q.options.some((o) => o.id === pick && o.isCorrect);
      }).length,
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
      <div className="card animate-in mx-auto max-w-lg p-8 text-center">
        <span
          className={cn(
            "mx-auto grid size-16 place-items-center rounded-full",
            pct >= 80 ? "bg-ok-50 text-ok-700" : "bg-brand-50 text-brand-700",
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
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line bg-white text-sm font-bold text-ink hover:border-brand-300"
          >
            <RotateCcw className="size-4" />
            Recommencer
          </button>
          <Link
            href={backHref}
            className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-700 text-sm font-bold text-white hover:bg-brand-800"
          >
            Terminer
          </Link>
        </div>
      </div>
    );
  }

  async function reveal(optionId: string | null) {
    if (busy || isRevealed) return;
    setBusy(true);

    if (optionId) setSelected((prev) => ({ ...prev, [question.id]: optionId }));
    setRevealed((prev) => ({ ...prev, [question.id]: true }));

    if (canPersist) {
      try {
        await fetch("/api/practice/answer", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            questionId: question.id,
            optionId,
          }),
        });
      } catch {
        // Practice still works offline; progress sync is best-effort.
      }
    }
    setBusy(false);
  }

  function next() {
    if (index + 1 >= questions.length) {
      setDone(true);
      return;
    }
    setIndex((i) => i + 1);
  }

  const correctOption = question.options.find((o) => o.isCorrect);

  return (
    <div className="mx-auto max-w-2xl">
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
        </div>

        <ul className="grid gap-2.5 p-4">
          {question.options.map((option) => {
            const isChosen = chosen === option.id;
            const showCorrect = isRevealed && option.isCorrect;
            const showWrong = isRevealed && isChosen && !option.isCorrect;

            return (
              <li key={option.id}>
                <button
                  type="button"
                  onClick={() => reveal(option.id)}
                  disabled={isRevealed || busy}
                  className={cn(
                    "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all",
                    !isRevealed && "border-line bg-white hover:border-brand-300 hover:bg-brand-50/40",
                    showCorrect && "border-ok-500 bg-ok-50",
                    showWrong && "border-bad-500 bg-bad-50",
                    isRevealed && !showCorrect && !showWrong && "border-line bg-white opacity-60",
                  )}
                >
                  <span
                    className={cn(
                      "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold",
                      showCorrect && "border-ok-600 bg-ok-600 text-white",
                      showWrong && "border-bad-600 bg-bad-600 text-white",
                      !showCorrect && !showWrong && "border-stone-300 text-muted",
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

        {isRevealed ? (
          <div className="border-t border-line bg-stone-50/60 px-5 py-4">
            <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
              Explication
            </p>
            <div className="mt-1.5">
              <Bilingual
                text={question.explanation}
                lang={settings.questionLanguage}
                showFrench={settings.showFrench}
                showTranslation={settings.showTranslation}
                size="sm"
              />
            </div>

            {!correctOption ? null : null}

            <button
              type="button"
              onClick={next}
              className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl bg-brand-700 text-sm font-bold text-white hover:bg-brand-800"
            >
              {index + 1 >= questions.length ? "Terminer la session" : "Question suivante"}
              <ChevronRight className="size-4" />
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}
