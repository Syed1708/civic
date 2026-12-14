export interface SessionAnswer {
  optionIds: string[];
  at: number;
  isCorrect?: boolean;
}

export interface ExamSession {
  /** Questions still to answer, in order. */
  queue: string[];
  /** Questions the candidate passed on; returned once at the end. */
  skipped: string[];
  /** Every question in the order it was presented the first time. */
  order: string[];
  answers: Record<string, SessionAnswer>;
  skipCounts: Record<string, number>;
  startedAt: number;
  deadlineAt: number;
  finishedAt: number | null;
}

export interface SessionConfig {
  durationSec: number;
  now?: number;
}

export const MAX_SKIPS_PER_QUESTION = 1;

export function createSession(questionIds: readonly string[], config: SessionConfig): ExamSession {
  const now = config.now ?? Date.now();
  return {
    queue: [...questionIds],
    skipped: [],
    order: [...questionIds],
    answers: {},
    skipCounts: {},
    startedAt: now,
    deadlineAt: now + config.durationSec * 1000,
    finishedAt: null,
  };
}

export function currentQuestionId(session: ExamSession): string | null {
  return session.queue[0] ?? null;
}

export function remainingMs(session: ExamSession, now = Date.now()): number {
  return Math.max(0, session.deadlineAt - now);
}

export function isFinished(session: ExamSession): boolean {
  return session.finishedAt !== null;
}

export function canSkip(session: ExamSession): boolean {
  const id = currentQuestionId(session);
  if (!id) return false;
  return (session.skipCounts[id] ?? 0) < MAX_SKIPS_PER_QUESTION;
}

/**
 * Answer the current question. An empty array = validated without picking an
 * option, which the official rules count as a wrong answer.
 */
export function answerCurrent(
  session: ExamSession,
  optionIds: readonly string[],
  now = Date.now(),
): ExamSession {
  if (isFinished(session)) return session;
  const id = currentQuestionId(session);
  if (!id) return session;

  return {
    ...session,
    queue: session.queue.slice(1),
    answers: { ...session.answers, [id]: { optionIds: [...optionIds], at: now } },
  };
}

/** Pass on the current question; it comes back after the rest of the exam. */
export function skipCurrent(session: ExamSession): ExamSession {
  if (isFinished(session) || !canSkip(session)) return session;
  const id = currentQuestionId(session);
  if (!id) return session;

  return {
    ...session,
    queue: session.queue.slice(1),
    skipped: [...session.skipped, id],
    skipCounts: { ...session.skipCounts, [id]: (session.skipCounts[id] ?? 0) + 1 },
  };
}

/**
 * Advance the queue. When the main queue is empty, skipped questions are
 * re-queued once. Returns a finished session when nothing is left.
 */
export function advance(session: ExamSession, now = Date.now()): ExamSession {
  if (session.finishedAt !== null) return session;
  if (session.queue.length > 0) return session;

  if (session.skipped.length > 0) {
    return { ...session, queue: [...session.skipped], skipped: [] };
  }

  return { ...session, finishedAt: now };
}

/** Convenience: answer (or skip) and advance in one step. */
export function step(
  session: ExamSession,
  action: { type: "answer"; optionIds: string[] } | { type: "skip" },
  now = Date.now(),
): ExamSession {
  const next = action.type === "skip" ? skipCurrent(session) : answerCurrent(session, action.optionIds, now);
  const advanced = advance(next, now);

  // A fresh skipped question appended at the tail must not be presented twice
  // before the candidate has seen the rest — advance() re-queues them only once.
  return advanced;
}

export function sessionProgress(session: ExamSession): {
  answered: number;
  total: number;
  position: number;
} {
  const answered = Object.keys(session.answers).length;
  return {
    answered,
    total: session.order.length,
    position: Math.min(answered + 1, session.order.length),
  };
}

/** Map of questionId -> chosen option ids, ready for scoreExam(). */
export function sessionAnswerMap(session: ExamSession): Record<string, string[]> {
  return Object.fromEntries(
    Object.entries(session.answers).map(([id, answer]) => [id, answer.optionIds]),
  );
}
