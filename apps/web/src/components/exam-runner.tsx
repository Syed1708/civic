"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  ClipboardCheck,
  Clock,
  FastForward,
  Flag,
  GraduationCap,
  Info,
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
import { Button } from "@/components/ui/button";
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
    <div className="rounded-2xl border border-line bg-surface p-4 shadow-[0_1px_0_oklch(1_0_0/0.03)_inset]">
      <p className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        <span className="text-accent">{icon}</span>
        {label}
      </p>
      <p className="mt-2 font-display text-2xl font-semibold leading-none tracking-tight text-ink tabular-nums">
        {value}
      </p>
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

  useEffect(() => {
    if (!confirmFinish) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setConfirmFinish(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [confirmFinish]);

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

  const leftSec = Math.max(0, Math.ceil(left / 1000));
  const urgent = left < 5 * 60 * 1000;
  const critical = left < 60 * 1000;
  const durationMin = Math.round(durationSec / 60);
  const timePct =
    durationSec > 0 ? Math.min(100, Math.max(0, (left / (durationSec * 1000)) * 100)) : 0;

  if (!session) {
    return (
      <div className="mx-auto w-full max-w-4xl">
        <section className="card overflow-hidden">
          <div className="relative overflow-hidden border-b border-line bg-brand-50/60 px-5 py-7 sm:px-8 sm:py-8">
            <div aria-hidden className="pinstripe pointer-events-none absolute inset-0 opacity-50" />
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 [background:radial-gradient(55%_80%_at_92%_0%,var(--color-brand-100),transparent_72%)]"
            />
            <div className="relative flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-5">
              <span className="grid size-12 shrink-0 place-items-center rounded-2xl border border-brand-200/80 bg-primary text-white shadow-sm">
                <ClipboardCheck className="size-6" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-accent">
                  {t("exam.title")}
                </p>
                <h1 className="mt-1 font-display text-3xl font-semibold leading-tight tracking-tight text-ink sm:text-[2.15rem]">
                  {examLabel}
                </h1>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-ink-soft">
                  {t("exam.introBody")}
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 py-6 sm:px-8 sm:py-7">
            <div className="grid gap-3 sm:grid-cols-3">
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

            <div className="mt-5 rounded-2xl border border-line bg-surface-muted/40 p-4 sm:p-5">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                {t("exam.rules")}
              </h2>
              <ul className="mt-3 grid gap-2.5">
                <li className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-soft">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border border-line bg-surface text-accent">
                    <Info className="size-3" />
                  </span>
                  <span>{t("exam.introRuleFrench")}</span>
                </li>
                <li className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-soft">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border border-line bg-surface text-accent">
                    <FastForward className="size-3" />
                  </span>
                  <span>{t("exam.introRuleSkip")}</span>
                </li>
                <li className="flex items-start gap-2.5 text-xs leading-relaxed text-ink-soft">
                  <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md border border-line bg-surface text-accent">
                    <Clock className="size-3" />
                  </span>
                  <span>{t("exam.introRuleTime")}</span>
                </li>
              </ul>
            </div>
          </div>

          {startError ? (
            <div className="border-t border-line px-5 py-3 sm:px-8">
              <p
                role="alert"
                className="rounded-xl border border-bad-200 bg-bad-50/70 px-3.5 py-2.5 text-xs font-semibold text-bad-800"
              >
                {startError}
              </p>
            </div>
          ) : null}

          <div className="flex flex-col-reverse items-stretch gap-3 border-t border-line bg-surface-muted/30 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-8">
            <p className="flex items-center gap-2 text-xs font-semibold text-ink-soft">
              <GraduationCap className="size-4 shrink-0 text-accent" />
              {t("exam.passMark", {
                pass: passMark,
                total: questions.length,
                percent: Math.round((passMark / Math.max(1, questions.length)) * 100),
              })}
            </p>
            <Button
              type="button"
              size="lg"
              onClick={start}
              disabled={starting}
              className="shrink-0"
            >
              {starting ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Play className="size-4" />
              )}
              {starting ? t("exam.starting") : t("exam.start")}
            </Button>
          </div>
        </section>
      </div>
    );
  }

  if (submitting) {
    return (
      <div className="grid min-h-[55vh] place-items-center">
        <div className="card w-full max-w-sm p-8 text-center">
          <div className="mx-auto grid size-14 place-items-center rounded-2xl border border-brand-200/80 bg-brand-50">
            <Loader2 className="size-6 animate-spin text-accent" />
          </div>
          <p className="mt-4 text-sm font-semibold text-ink">{t("exam.grading")}</p>
        </div>
      </div>
    );
  }

  const questionNumber =
    activeId !== null ? Math.max(1, session.order.indexOf(activeId) + 1) : progressInfo.position;

  return (
    <div className="w-full space-y-5">
      <div className="sticky top-16 z-10 overflow-hidden rounded-2xl border border-line bg-surface/90 shadow-card backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5">
          <div className="min-w-0">
            <p className="truncate text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {examLabel}
            </p>
            <p className="mt-0.5 truncate text-sm font-semibold text-ink">
              {t("exam.questionOf", {
                current: questionNumber,
                total: progressInfo.total,
              })}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div
              role="timer"
              aria-label={`${t("exam.timeLeft")} ${formatClock(leftSec)}`}
              suppressHydrationWarning
              className={cn(
                "flex items-center gap-2.5 rounded-xl border px-3.5 py-2 shadow-sm transition-colors",
                urgent
                  ? "border-bad-500/50 bg-bad-50 text-bad-700"
                  : "border-line bg-surface text-ink",
                urgent && "exam-timer-pulse",
                critical &&
                  "exam-timer-critical border-bad-500/70 bg-bad-100 text-bad-800",
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "exam-timer-dot size-3 shrink-0 rounded-full",
                  critical ? "bg-bad-600" : "bg-bad-500",
                )}
              />
              <Clock
                aria-hidden
                className={cn(
                  "hidden size-4 sm:block",
                  urgent ? "text-bad-600" : "text-muted",
                )}
              />
              <span className="flex flex-col leading-none">
                <span
                  className={cn(
                    "text-[9px] font-semibold uppercase tracking-[0.12em]",
                    urgent ? "text-bad-700/80" : "text-muted",
                  )}
                >
                  {t("exam.timeLeft")}
                </span>
                <span
                  suppressHydrationWarning
                  className="exam-timer-digits mt-0.5 font-display text-2xl font-semibold leading-none tabular-nums"
                >
                  {formatClock(leftSec)}
                </span>
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setConfirmFinish(true)}
              aria-label={t("exam.finish")}
              className="h-10 px-3 hover:border-bad-300 hover:bg-bad-50 hover:text-bad-700 sm:px-4"
            >
              <Flag className="size-3.5" />
              <span className="hidden sm:inline">{t("exam.finish")}</span>
            </Button>
          </div>
        </div>
        <div className="h-1.5 w-full bg-surface-strong" aria-hidden>
          <div
            suppressHydrationWarning
            className={cn(
              "h-full transition-[width] duration-1000 ease-linear",
              urgent ? "bg-bad-500" : "bg-primary",
            )}
            style={{ width: `${timePct}%` }}
          />
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(15rem,18rem)] lg:items-start xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          {question ? (
            <article className="card overflow-hidden">
              <div className="border-b border-line px-5 py-5 sm:px-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-200/80 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-accent">
                    <ListChecks className="size-3.5" />
                    {question.kind === "SITUATION"
                      ? t("question.kindSituation")
                      : t("question.kindKnowledge")}
                  </span>
                  {isMulti ? (
                    <span
                      title={t("question.multipleChoiceHint")}
                      className="rounded-full border border-line bg-surface-muted px-2.5 py-1 text-[11px] font-semibold text-ink-soft"
                    >
                      {t("question.multipleChoice")}
                    </span>
                  ) : null}
                </div>

                <div className="mt-4">
                  <Bilingual
                    text={question.text}
                    lang="fr"
                    showFrench
                    showTranslation={false}
                    size="lg"
                  />
                </div>
                <QuestionMedia media={question.media} lang="fr" />

                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line/70 pt-3">
                  <SpeakButton text={question.text.fr} lang="fr" />
                  <ReportQuestionButton questionId={question.id} lang={lang} />
                </div>
              </div>

              <ul className="grid gap-2.5 p-4 sm:p-6">
                {question.options.map((option) => {
                  const picked = pending.includes(option.id);
                  return (
                    <li key={option.id}>
                      <button
                        type="button"
                        onClick={() => toggleOption(option.id)}
                        aria-pressed={isMulti ? picked : undefined}
                        className={cn(
                          "group flex w-full items-start gap-3.5 rounded-2xl border p-4 text-left transition-all duration-150 active:scale-[0.995]",
                          picked
                            ? "border-accent bg-brand-50 shadow-sm ring-1 ring-accent/20"
                            : "border-line bg-surface hover:border-brand-300 hover:bg-surface-muted/60",
                        )}
                      >
                        <span
                          className={cn(
                            "mt-0.5 grid size-9 shrink-0 place-items-center rounded-xl border text-sm font-bold transition-colors",
                            picked
                              ? "border-primary bg-primary text-white"
                              : "border-field-border bg-surface text-ink-soft group-hover:border-accent group-hover:text-accent",
                          )}
                        >
                          {String.fromCharCode(96 + option.ord)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <Bilingual
                            text={option.text}
                            lang="fr"
                            showFrench
                            showTranslation={false}
                            size="sm"
                          />
                        </span>
                        <span
                          aria-hidden
                          className={cn(
                            "mt-1 grid size-5 shrink-0 place-items-center rounded-full border transition-opacity",
                            picked
                              ? "border-accent bg-accent text-white opacity-100"
                              : "border-line opacity-0",
                          )}
                        >
                          <Check className="size-3" />
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface-muted/40 px-4 py-3.5 sm:px-6">
                <Button
                  type="button"
                  variant="outline"
                  onClick={skip}
                  disabled={!canSkip(session)}
                >
                  <FastForward className="size-3.5" />
                  {t("exam.skip")}
                </Button>

                {isMulti ? (
                  <Button
                    type="button"
                    onClick={() => choose(pending)}
                    disabled={pending.length === 0}
                  >
                    {t("exam.validate")}
                    <ChevronRight className="size-4 rtl:rotate-180" />
                  </Button>
                ) : (
                  <p className="text-xs text-muted">{t("exam.lockedNote")}</p>
                )}
              </div>
            </article>
          ) : null}
        </div>

        <aside className="space-y-4">
          <section className="card p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
                {t("nav.progress")}
              </h2>
              <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-brand-200/70 bg-brand-50 text-accent">
                <ListChecks className="size-4" />
              </span>
            </div>
            <div className="mt-3 flex items-baseline gap-1.5 font-display text-[2rem] font-semibold leading-none tracking-tight text-ink tabular-nums">
              {progressInfo.answered}
              <span className="font-sans text-sm font-medium text-muted">
                / {progressInfo.total}
              </span>
            </div>
            <Progress
              value={progressInfo.answered}
              max={progressInfo.total}
              className="mt-3.5"
            />
            <dl className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-xl border border-line bg-surface-muted/50 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  {t("exam.answeredLabel")}
                </dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
                  {progressInfo.answered}
                </dd>
              </div>
              <div className="rounded-xl border border-line bg-surface-muted/50 px-3 py-2">
                <dt className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  {t("exam.remaining")}
                </dt>
                <dd className="mt-0.5 text-sm font-semibold tabular-nums text-ink">
                  {Math.max(0, progressInfo.total - progressInfo.answered)}
                </dd>
              </div>
            </dl>
          </section>

          <section className="card p-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {t("exam.navigator")}
            </h2>
            <ol className="mt-3.5 grid grid-cols-8 gap-1.5 sm:grid-cols-10 lg:grid-cols-6 xl:grid-cols-8">
              {session.order.map((qid, index) => {
                const answered = Boolean(session.answers[qid]);
                const skipped = !answered && (session.skipCounts[qid] ?? 0) > 0;
                const current = qid === activeId;
                return (
                  <li key={qid}>
                    <span
                      title={t("exam.questionOf", {
                        current: index + 1,
                        total: session.order.length,
                      })}
                      aria-current={current ? "step" : undefined}
                      className={cn(
                        "grid aspect-square place-items-center rounded-lg border text-[11px] font-semibold tabular-nums transition-colors",
                        answered
                          ? "border-primary bg-primary text-white"
                          : skipped
                            ? "border-warn-600/70 bg-warn-100 text-warn-900"
                            : "border-line bg-surface-muted/60 text-muted",
                        current && "ring-2 ring-accent ring-offset-2 ring-offset-surface",
                      )}
                    >
                      {index + 1}
                    </span>
                  </li>
                );
              })}
            </ol>
            <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1.5 border-t border-line pt-3 text-[10px] font-medium text-muted">
              <span className="inline-flex items-center gap-1.5">
                <span aria-hidden className="size-2.5 rounded-sm bg-primary" />
                {t("exam.answeredLabel")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2.5 rounded-sm border border-warn-600/70 bg-warn-100"
                />
                {t("exam.skippedLabel")}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden
                  className="size-2.5 rounded-sm border border-line bg-surface-muted"
                />
                {t("exam.remaining")}
              </span>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {t("exam.rules")}
            </h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-muted">
              <li className="flex items-start gap-2">
                <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-accent" />
                {t("exam.skipNote")}
              </li>
              <li className="flex items-start gap-2">
                <span aria-hidden className="mt-1.5 size-1.5 shrink-0 rounded-full bg-bad-500" />
                {t("exam.introRuleTime")}
              </li>
            </ul>
          </section>
        </aside>
      </div>

      {confirmFinish ? (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-stone-950/60 px-4 backdrop-blur-sm"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setConfirmFinish(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="exam-finish-title"
            className="card w-full max-w-md overflow-hidden"
          >
            <div className="flex items-start gap-3.5 px-6 pt-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl border border-warn-200 bg-warn-50 text-warn-700">
                <Flag className="size-5" />
              </span>
              <div className="min-w-0">
                <h2
                  id="exam-finish-title"
                  className="font-display text-2xl font-semibold leading-tight tracking-tight text-ink"
                >
                  {t("exam.finishTitle")}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">
                  {t("exam.unansweredWarning", {
                    count: progressInfo.total - progressInfo.answered,
                  })}
                </p>
              </div>
            </div>

            <div className="mt-5 grid grid-cols-2 divide-x divide-line border-y border-line bg-surface-muted/40 text-center">
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  {t("exam.answeredLabel")}
                </p>
                <p className="mt-0.5 font-display text-xl font-semibold text-ink tabular-nums">
                  {progressInfo.answered}/{progressInfo.total}
                </p>
              </div>
              <div className="px-4 py-3">
                <p className="text-[10px] font-semibold uppercase tracking-[0.1em] text-muted">
                  {t("exam.timeLeft")}
                </p>
                <p className="mt-0.5 font-display text-xl font-semibold text-ink tabular-nums">
                  {formatClock(leftSec)}
                </p>
              </div>
            </div>

            <div className="flex flex-col-reverse gap-2 px-6 py-4 sm:flex-row sm:justify-end">
              <Button
                type="button"
                variant="outline"
                onClick={() => setConfirmFinish(false)}
                autoFocus
              >
                {t("train.continue")}
              </Button>
              <Button type="button" onClick={finishEarly}>
                {t("exam.finishYes")}
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
