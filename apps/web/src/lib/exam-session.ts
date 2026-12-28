import type { ExamQuestion, ExamSession } from "@civic/core";

export function isExamSession(value: unknown): value is ExamSession {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const candidate = value as Record<string, unknown>;
  const isStringArray = (input: unknown): input is string[] =>
    Array.isArray(input) && input.every((item) => typeof item === "string");
  return (
    isStringArray(candidate.queue) &&
    isStringArray(candidate.skipped) &&
    isStringArray(candidate.order) &&
    typeof candidate.answers === "object" &&
    candidate.answers !== null &&
    !Array.isArray(candidate.answers) &&
    typeof candidate.skipCounts === "object" &&
    candidate.skipCounts !== null &&
    !Array.isArray(candidate.skipCounts) &&
    typeof candidate.startedAt === "number" &&
    typeof candidate.deadlineAt === "number" &&
    (candidate.finishedAt === null || typeof candidate.finishedAt === "number")
  );
}

export function isAttemptOpen(
  startedAtMs: number,
  durationSec: number,
  nowMs: number = Date.now(),
): boolean {
  return startedAtMs + durationSec * 1000 > nowMs;
}

export function readDurationSec(config: unknown): number | null {
  if (config && typeof config === "object" && "durationSec" in config) {
    const value = (config as { durationSec?: unknown }).durationSec;
    if (typeof value === "number" && value > 0) return value;
  }
  return null;
}

export function applyOptionOrders(questions: ExamQuestion[], orders: unknown): ExamQuestion[] {
  if (!orders || typeof orders !== "object") return questions;
  const map = orders as Record<string, unknown>;
  return questions.map((question) => {
    const order = map[question.id];
    if (!Array.isArray(order)) return question;
    const byId = new Map(question.options.map((option) => [option.id, option]));
    const ordered = order.map((optionId) =>
      typeof optionId === "string" ? byId.get(optionId) : undefined,
    );
    if (ordered.length !== question.options.length || ordered.some((option) => !option)) {
      return question;
    }
    return { ...question, options: ordered as ExamQuestion["options"] };
  });
}

export function sanitizeOptionOrders(
  input: unknown,
  questions: ExamQuestion[],
): Record<string, string[]> {
  const result: Record<string, string[]> = {};
  if (!input || typeof input !== "object") return result;
  const source = input as Record<string, unknown>;
  for (const question of questions) {
    const candidate = source[question.id];
    if (!Array.isArray(candidate)) continue;
    const valid = new Set(question.options.map((option) => option.id));
    const ordered = candidate.filter((id): id is string => typeof id === "string" && valid.has(id));
    if (ordered.length === question.options.length && new Set(ordered).size === ordered.length) {
      result[question.id] = ordered;
    }
  }
  return result;
}
