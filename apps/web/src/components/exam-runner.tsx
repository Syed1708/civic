"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronRight, Clock, Flag, FastForward, X } from "lucide-react";
import type { ExamQuestion, Lang, LanguageSettings } from "@civic/core";
import {
  createSession,
  currentQuestionId,
  answerCurrent,
  skipCurrent,
  advance,
  canSkip,
  remainingMs,
  sessionAnswerMap,
  sessionProgress,
} from "@civic/core";
import type { ExamSession } from "@civic/core";
import { Bilingual } from "@/components/bilingual";
import { QuestionMedia } from "@/components/question-media";
import { Progress } from "@/components/ui/progress";
import { cn, formatClock } from "@/lib/utils";

export function ExamRunner({
  questions,
  lang,
  settings,
  mockTestId,
  durationSec,
}: {
  questions: ExamQuestion[];
  lang: Lang;
  settings: LanguageSettings;
  mockTestId: string;
  durationSec: number;
}) {
  const router = useRouter();
  const [session, setSession] = useState<ExamSession>(() =>
    createSession(
      questions.map((q) => q.id),
      { durationSec },
    ),
  );
  const [now, setNow] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [pending, setPending] = useState<string[]>([]);
  const questionStart = useRef(Date.now());
  const submitted = useRef(false);

  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const activeId = currentQuestionId(session);
  const question = activeId ? byId.get(activeId) : undefined;
  const isMulti = question?.type === "MULTIPLE_CHOICE";
  const progressInfo = sessionProgress(session);
  const left = remainingMs(session, now);
  const finished = session.finishedAt !== null;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-submit when the clock runs out.
  useEffect(() => {
    if (left <= 0 && !finished && !submitted.current) {
      void submit(sessionAnswerMap(session));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, finished]);

  async function submit(answers: Record<string, string[]>) {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);

    try {
      const response = await fetch("/api/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mockTestId, answers }),
      });
      const data = await response.json();
      if (data.attemptId) {
        router.push(`/exam/${data.attemptId}`);
      } else {
        router.push("/exam");
      }
    } catch {
      setSubmitting(false);
      submitted.current = false;
    }
  }

  function choose(optionIds: string[]) {
    if (finished) return;
    const next = advance(answerCurrent(session, optionIds), Date.now());
    questionStart.current = Date.now();
    setPending([]);
    setSession(next);

    if (next.finishedAt) void submit(sessionAnswerMap(next));
  }

  function toggleOption(optionId: string) {
    if (finished) return;
    if (!isMulti) {
      choose([optionId]);
      return;
    }
    setPending((prev) =>
      prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId],
    );
  }

  function skip() {
    if (!canSkip(session)) return;
    const next = advance(skipCurrent(session), Date.now());
    questionStart.current = Date.now();
    setPending([]);
    setSession(next);
  }

  function finishEarly() {
    const next = advance({ ...session, queue: [] }, Date.now());
    setSession(next);
    void submit(sessionAnswerMap(next));
    setConfirmFinish(false);
  }

  const urgent = left < 5 * 60 * 1000;

  if (submitting) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="text-center">
          <div className="mx-auto size-10 animate-spin rounded-full border-3 border-brand-200 border-t-brand-700" />
          <p className="mt-4 text-sm font-semibold text-muted">Correction en cours…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="rounded-lg bg-white px-2.5 py-1.5 text-ink shadow-sm ring-1 ring-line">
            {progressInfo.answered}/{progressInfo.total}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 shadow-sm ring-1",
              urgent
                ? "bg-bad-50 text-bad-700 ring-red-200"
                : "bg-white text-ink-soft ring-line",
            )}
          >
            <Clock className="size-3.5" />
            {formatClock(left / 1000)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setConfirmFinish(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-bold text-ink-soft hover:border-bad-300 hover:text-bad-700"
        >
          <Flag className="size-3.5" />
          Terminer
        </button>
      </div>

      <Progress value={progressInfo.answered} max={progressInfo.total} className="mb-4" />

      {question ? (
        <div className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-md bg-brand-600 px-1.5 py-0.5 text-[10px] font-bold text-white">
                {progressInfo.answered + 1}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted">
                {question.kind === "SITUATION" ? "Situation" : "Connaissance"}
              </span>
              {isMulti ? (
                <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                  Choix multiples
                </span>
              ) : null}
            </div>
            <Bilingual
              text={question.text}
              lang={settings.questionLanguage}
              showFrench={settings.showFrench}
              showTranslation={settings.showTranslation}
              size="lg"
            />
            <QuestionMedia media={question.media} lang={settings.questionLanguage} />
          </div>

          <ul className="grid gap-2.5 p-4">
            {question.options.map((option) => {
              const picked = pending.includes(option.id);
              return (
                <li key={option.id}>
                  <button
                    type="button"
                    onClick={() => toggleOption(option.id)}
                    className={cn(
                      "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all hover:border-brand-300 hover:bg-brand-50/40 active:scale-[0.995]",
                      picked ? "border-brand-400 bg-brand-50" : "border-line bg-white",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold",
                        picked
                          ? "border-brand-500 bg-brand-500 text-white"
                          : "border-stone-300 text-muted",
                      )}
                    >
                      {String.fromCharCode(96 + option.ord)}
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

          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3">
            <button
              type="button"
              onClick={skip}
              disabled={!canSkip(session)}
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink-soft transition-colors hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FastForward className="size-3.5" />
              Passer
            </button>

            {isMulti ? (
              <button
                type="button"
                onClick={() => choose(pending)}
                disabled={pending.length === 0}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-4 text-sm font-bold text-white hover:bg-brand-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Valider
                <ChevronRight className="size-4" />
              </button>
            ) : (
              <p className="hidden text-[11px] text-muted sm:block">
                Une réponse validée ne peut plus être modifiée.
              </p>
            )}
          </div>
        </div>
      ) : null}

      {confirmFinish ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/50 px-4 backdrop-blur-sm">
          <div className="card w-full max-w-sm p-6">
            <h2 className="text-base font-extrabold text-ink">Terminer l'examen ?</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {progressInfo.total - progressInfo.answered} question(s) sans réponse
              compteront comme fausses.
            </p>
            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={finishEarly}
                className="h-11 rounded-xl bg-brand-700 text-sm font-bold text-white hover:bg-brand-800"
              >
                Oui, terminer
              </button>
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                className="h-11 rounded-xl border border-line bg-white text-sm font-bold text-ink-soft"
              >
                Continuer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
