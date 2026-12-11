import type { ProgressState } from "./types";

export const MIN_EASE = 1.3;
export const DEFAULT_EASE = 2.5;

/** SM-2-lite scheduling. `quality` follows SM-2: 0-2 = fail, 3-5 = pass. */
export function scheduleReview(
  state: ProgressState,
  quality: number,
  now: Date = new Date(),
): ProgressState {
  const q = clamp(Math.round(quality), 0, 5);
  const easeFactor = Math.max(
    MIN_EASE,
    state.easeFactor + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02)),
  );

  let repetitions: number;
  let interval: number;

  if (q < 3) {
    repetitions = 0;
    interval = 1;
  } else {
    repetitions = state.repetitions + 1;
    if (repetitions === 1) interval = 1;
    else if (repetitions === 2) interval = 6;
    else interval = Math.round(Math.max(1, state.interval) * easeFactor);
  }

  const nextReviewAt = new Date(now.getTime() + interval * 24 * 60 * 60 * 1000);

  return { easeFactor, repetitions, interval, nextReviewAt };
}

/** Map a graded answer to an SM-2 quality score. */
export function qualityFromAnswer(isCorrect: boolean, elapsedMs: number, parMs = 20_000): number {
  if (!isCorrect) return 1;
  if (elapsedMs <= parMs * 0.5) return 5;
  if (elapsedMs <= parMs) return 4;
  return 3;
}

export function isDue(state: { nextReviewAt?: Date | null }, now: Date = new Date()): boolean {
  if (!state.nextReviewAt) return false;
  return state.nextReviewAt.getTime() <= now.getTime();
}

export function accuracy(state: { correctCount: number; seenCount: number }): number {
  if (state.seenCount === 0) return 0;
  return state.correctCount / state.seenCount;
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}
