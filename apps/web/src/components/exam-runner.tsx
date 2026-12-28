"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  ChevronRight,
  ClipboardCheck,
  Clock,
  Flag,
  FastForward,
  GraduationCap,
  ListChecks,
  Loader2,
  Play,
} from "lucide-react";
import type { ExamQuestion } from "@civic/core";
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
import { ReportQuestionButton } from "@/components/report-question-button";
import { SpeakButton } from "@/components/speak-button";
import { useLang } from "@/components/language-provider";
import { Progress } from "@/components/ui/progress";
import { cn, formatClock } from "@/lib/utils";

function IntroStat({
  icon,
  label,
  value,
}: {
  icon: ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-3.5">
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wide text-muted">
        {icon}
        {label}
      </p>
      <p className="mt-1 text-lg font-extrabold tracking-tight text-ink">{value}</p>
    </div>
  );
}

export function ExamRunner({
  questions,
  mockTestId,
  durationSec,
  examLabel,
  passMark,
  resumed,
}: {
  questions: ExamQuestion[];
  mockTestId: string;
  durationSec: number;
  examLabel: string;
  passMark: number;
  resumed?: { attemptId: string; session: ExamSession };
}) {
  const { t, lang } = useLang();
  const router = useRouter();
  const [session, setSession] = useState<ExamSession | null>(resumed?.session ?? null);
  const [now, setNow] = useState(() => Date.now());
  const [submitting, setSubmitting] = useState(false);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [confirmFinish, setConfirmFinish] = useState(false);
  const [pending, setPending] = useState<string[]>([]);
  const questionStart = useRef(Date.now());
  const submitted = useRef(false);
  const attemptId = useRef<string | null>(resumed?.attemptId ?? null);

  const byId = useMemo(() => new Map(questions.map((q) => [q.id, q])), [questions]);
  const activeId = session ? currentQuestionId(session) : null;
  const question = activeId ? byId.get(activeId) : undefined;
  const isMulti = question?.type === "MULTIPLE_CHOICE";
  const progressInfo = session
    ? sessionProgress(session)
    : { answered: 0, total: questions.length, position: 1 };
  const left = session ? remainingMs(session, now) : durationSec * 1000;
  const finished = session ? session.finishedAt !== null : false;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Auto-submit when the clock runs out.
  useEffect(() => {
    if (session && left <= 0 && !finished && !submitted.current) {
      void submit(sessionAnswerMap(session));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left, finished, session]);

  // Persist the live session so a refresh resumes the exam where it left off.
  useEffect(() => {
    const id = attemptId.current;
    if (!session || !id || session.finishedAt !== null || submitting) return;
    void fetch(`/api/exam/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session }),
      keepalive: true,
    }).catch(() => undefined);
  }, [session, submitting]);

  useEffect(() => {
    if (!session || session.finishedAt !== null || submitting) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [session, submitting]);

  async function submit(answers: Record<string, string[]>) {
    if (submitted.current) return;
    submitted.current = true;
    setSubmitting(true);

    try {
      const response = await fetch("/api/exam/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mockTestId, attemptId: attemptId.current ?? undefined, answers }),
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

  async function start() {
    if (starting) return;
    setStarting(true);
    setStartError(null);
    try {
      const optionOrders = Object.fromEntries(
        questions.map((q) => [q.id, q.options.map((option) => option.id)]),
      );
      const response = await fetch("/api/exam/start", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mockTestId, optionOrders }),
      });
      const data = await response.json();
      if (!response.ok || typeof data.attemptId !== "string") {
        throw new Error(typeof data.error === "string" ? data.error : "start_failed");
      }
      const parsed = typeof data.startedAt === "string" ? Date.parse(data.startedAt) : NaN;
      const startedAt = Number.isFinite(parsed) ? parsed : Date.now();
      attemptId.current = data.attemptId;
      setPending([]);
      setNow(Date.now());
      questionStart.current = Date.now();
      submitted.current = false;
      setSession(
        createSession(
          questions.map((q) => q.id),
          { durationSec, now: startedAt },
        ),
      );
    } catch {
      setStartError(t("common.error"));
    } finally {
      setStarting(false);
    }
  }

  function choose(optionIds: string[]) {
    if (!session || finished) return;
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
    if (!session || !canSkip(session)) return;
    const next = advance(skipCurrent(session), Date.now());
    questionStart.current = Date.now();
    setPending([]);
    setSession(next);
  }

  function finishEarly() {
    if (!session) return;
    const next = advance({ ...session, queue: [] }, Date.now());
    setSession(next);
    void submit(sessionAnswerMap(next));
    setConfirmFinish(false);
  }

  const urgent = left < 5 * 60 * 1000;
  const durationMin = Math.round(durationSec / 60);

  if (!session) {
    return (
      <div className="w-full">
        <div className="card overflow-hidden">
          <div className="border-b border-line bg-brand-50/40 px-6 py-6">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-primary text-white">
                <ClipboardCheck className="size-5" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-accent">
                  {t("exam.title")}
                </p>
                <h2 className="mt-0.5 text-xl font-extrabold tracking-tight text-ink">
                  {examLabel}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {t("exam.introBody")}
                </p>
              </div>
            </div>
          </div>

          <div className="grid gap-3 p-5 sm:grid-cols-3 sm:p-6">
            <IntroStat
              icon={<ListChecks className="size-3.5" />}
              label={t("common.questions")}
              value={`${questions.length}`}
            />
            <IntroStat
              icon={<Clock className="size-3.5" />}
              label={t("exam.duration")}
              value={`${durationMin} ${t("common.min")}`}
            />
            <IntroStat
              icon={<GraduationCap className="size-3.5" />}
              label={t("exam.introPass")}
              value={`${passMark}/${questions.length}`}
            />
          </div>

          <div className="border-t border-line bg-surface-muted/50 px-6 py-4 text-xs leading-relaxed text-muted">
            <ul className="space-y-1.5">
              <li>• {t("exam.introRuleFrench")}</li>
              <li>• {t("exam.introRuleSkip")}</li>
              <li>• {t("exam.introRuleTime")}</li>
            </ul>
          </div>

          {startError ? (
            <div className="border-t border-line px-6 py-3">
              <p className="rounded-xl border border-bad-500/40 bg-bad-50/60 p-3 text-xs font-semibold text-bad-700">
                {startError}
              </p>
            </div>
          ) : null}

          <div className="flex justify-end border-t border-line p-4">
            <button
              type="button"
              onClick={start}
              disabled={starting}
              className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover disabled:opacity-60"
            >
              {starting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Play className="size-4" />
              )}
              {t("exam.start")}
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (submitting) {
    return (
      <div className="grid min-h-[50vh] place-items-center">
        <div className="text-center">
          <div className="mx-auto size-10 animate-spin rounded-full border-3 border-brand-200 border-t-primary" />
          <p className="mt-4 text-sm font-semibold text-muted">{t("exam.grading")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <div className="mb-4 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 text-xs font-bold">
          <span className="hidden rounded-lg bg-surface px-2.5 py-1.5 text-ink shadow-sm ring-1 ring-line sm:inline-flex">
            {examLabel}
          </span>
          <span className="rounded-lg bg-surface px-2.5 py-1.5 text-ink shadow-sm ring-1 ring-line">
            {progressInfo.answered}/{progressInfo.total}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 shadow-sm ring-1",
              urgent
                ? "bg-bad-50 text-bad-700 ring-bad-200"
                : "bg-surface text-ink-soft ring-line",
            )}
          >
            <Clock className="size-3.5" />
            {formatClock(left / 1000)}
          </span>
        </div>

        <button
          type="button"
          onClick={() => setConfirmFinish(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs font-bold text-ink-soft hover:border-bad-300 hover:text-bad-700"
        >
          <Flag className="size-3.5" />
          {t("exam.finish")}
        </button>
      </div>

      <Progress value={progressInfo.answered} max={progressInfo.total} className="mb-4" />

      {question ? (
        <div className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <div className="mb-2 flex items-center gap-2">
              <span className="rounded-md bg-primary px-1.5 py-0.5 text-[10px] font-bold text-white">
                {progressInfo.answered + 1}
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wide text-muted">
                {question.kind === "SITUATION"
                  ? t("question.kindSituation")
                  : t("question.kindKnowledge")}
              </span>
              {isMulti ? (
                <span className="rounded-md bg-surface-strong px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                  {t("question.multipleChoice")}
                </span>
              ) : null}
            </div>
            <Bilingual text={question.text} lang="fr" showFrench showTranslation={false} size="lg" />
            <QuestionMedia media={question.media} lang="fr" />
            <div className="mt-3 flex items-center justify-between gap-2">
              <SpeakButton text={question.text.fr} lang="fr" />
              <ReportQuestionButton questionId={question.id} lang={lang} />
            </div>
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
                      "flex w-full items-start gap-3 rounded-xl border px-4 py-3 text-left transition-all hover:border-brand-300 hover:bg-brand-50 active:scale-[0.995]",
                      picked ? "border-accent bg-brand-50" : "border-line bg-surface",
                    )}
                  >
                    <span
                      className={cn(
                        "mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border text-[11px] font-bold",
                        picked
                          ? "border-primary bg-primary text-white"
                          : "border-line-strong text-muted",
                      )}
                    >
                      {String.fromCharCode(96 + option.ord)}
                    </span>
                    <Bilingual
                      text={option.text}
                      lang="fr"
                      showFrench
                      showTranslation={false}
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
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink-soft transition-colors hover:border-brand-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FastForward className="size-3.5" />
              {t("exam.skip")}
            </button>

            {isMulti ? (
              <button
                type="button"
                onClick={() => choose(pending)}
                disabled={pending.length === 0}
                className="inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t("exam.validate")}
                <ChevronRight className="size-4" />
              </button>
            ) : (
              <p className="hidden text-[11px] text-muted sm:block">
                {t("exam.lockedNote")}
              </p>
            )}
          </div>
        </div>
      ) : null}

      {confirmFinish ? (
        <div className="fixed inset-0 z-50 grid place-items-center bg-stone-950/50 px-4 backdrop-blur-sm">
          <div className="card w-full max-w-sm p-6">
            <h2 className="text-base font-extrabold text-ink">{t("exam.finishTitle")}</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {t("exam.unansweredWarning", {
                count: progressInfo.total - progressInfo.answered,
              })}
            </p>
            <div className="mt-5 grid gap-2">
              <button
                type="button"
                onClick={finishEarly}
                className="h-11 rounded-xl bg-primary text-sm font-bold text-white hover:bg-primary-hover"
              >
                {t("exam.finishYes")}
              </button>
              <button
                type="button"
                onClick={() => setConfirmFinish(false)}
                className="h-11 rounded-xl border border-line bg-surface text-sm font-bold text-ink-soft"
              >
                {t("train.continue")}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
