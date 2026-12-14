import { createRng, pickRandom, shuffle } from "./rng";
import type { ExamQuestion, ExamResult } from "./types";

/**
 * Official distribution of the 40 questions, per France Éducation International
 * (manuel du candidat). Keys are submodule codes; each entry says how many
 * questions that submodule contributes to the exam.
 */
export const EXAM_TEMPLATE = [
  { moduleCode: "valeurs", submoduleCode: "valeurs-symboles", count: 3 },
  { moduleCode: "valeurs", submoduleCode: "valeurs-laicite", count: 2 },
  { moduleCode: "valeurs", submoduleCode: "valeurs-situations", count: 6, kind: "SITUATION" as const },
  { moduleCode: "institutions", submoduleCode: "democratie-vote", count: 3 },
  { moduleCode: "institutions", submoduleCode: "organisation-republique", count: 2 },
  { moduleCode: "institutions", submoduleCode: "institutions-europeennes", count: 1 },
  { moduleCode: "droits", submoduleCode: "droits-fondamentaux", count: 2 },
  { moduleCode: "droits", submoduleCode: "obligations-devoirs", count: 3 },
  { moduleCode: "droits", submoduleCode: "droits-situations", count: 6, kind: "SITUATION" as const },
  { moduleCode: "histoire", submoduleCode: "histoire", count: 3 },
  { moduleCode: "histoire", submoduleCode: "geographie", count: 3 },
  { moduleCode: "histoire", submoduleCode: "patrimoine", count: 2 },
  { moduleCode: "vivre", submoduleCode: "demarches", count: 1 },
  { moduleCode: "vivre", submoduleCode: "sante", count: 1 },
  { moduleCode: "vivre", submoduleCode: "emploi", count: 1 },
  { moduleCode: "vivre", submoduleCode: "parentalite", count: 1 },
] as const;

export const EXAM_QUESTION_COUNT = 40;
export const EXAM_DURATION_SEC = 45 * 60;
export const PASS_RATIO = 0.8;

export interface BuildExamOptions {
  seed?: number;
  length?: number;
}

/**
 * Build an exam of 40 questions honoring the official per-submodule quotas.
 * Falls back to same-module questions, then any unused question, so a partially
 * filled content base still produces a playable exam.
 */
export function buildExam(
  questions: readonly ExamQuestion[],
  options: BuildExamOptions = {},
): ExamQuestion[] {
  const { seed = Date.now() % 2 ** 31, length = EXAM_QUESTION_COUNT } = options;
  const rng = createRng(seed);
  const used = new Set<string>();
  const picked: ExamQuestion[] = [];

  const take = (pool: ExamQuestion[], count: number): ExamQuestion[] => {
    const available = pool.filter((q) => !used.has(q.id));
    const chosen = pickRandom(available, count, rng);
    for (const q of chosen) used.add(q.id);
    return chosen;
  };

  for (const slot of EXAM_TEMPLATE) {
    const exact = questions.filter(
      (q) =>
        q.submoduleCode === slot.submoduleCode &&
        !used.has(q.id) &&
        (!("kind" in slot) || q.kind === slot.kind),
    );
    let chosen = take(exact, slot.count);

    if (chosen.length < slot.count) {
      const sameModule = questions.filter(
        (q) => q.moduleCode === slot.moduleCode && !used.has(q.id),
      );
      chosen = chosen.concat(take(sameModule, slot.count - chosen.length));
    }
    picked.push(...chosen);
  }

  if (picked.length < length) {
    picked.push(...take(questions.slice(), length - picked.length));
  }

  return shuffle(picked, rng).slice(0, length);
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

function questionWeight(question: ExamQuestion): number {
  return question.points ?? 1;
}

/** Exact-set match: every correct option and no other option. */
export function gradeAnswer(
  question: { options: readonly { id: string; isCorrect: boolean }[] },
  optionIds: readonly string[],
): boolean {
  const selected = [...new Set(optionIds)];
  const correctIds = question.options
    .filter((option) => option.isCorrect)
    .map((option) => option.id);
  return (
    selected.length > 0 &&
    selected.length === correctIds.length &&
    selected.every((id) => correctIds.includes(id))
  );
}

export function scoreExam(
  questions: readonly ExamQuestion[],
  answers: Readonly<Record<string, readonly string[] | undefined>>,
): ExamResult {
  const byModule: ExamResult["byModule"] = {};
  const bySubmodule: ExamResult["bySubmodule"] = {};
  const detail: ExamResult["answers"] = [];
  let correct = 0;
  let earned = 0;
  let points = 0;

  for (const q of questions) {
    const optionIds = [...new Set(answers[q.id] ?? [])];
    const isCorrect = gradeAnswer(q, optionIds);
    const weight = questionWeight(q);

    if (isCorrect) {
      correct++;
      earned += weight;
    }
    points += weight;

    for (const [bucket, key] of [
      [byModule, q.moduleCode],
      [bySubmodule, q.submoduleCode],
    ] as const) {
      bucket[key] ??= { correct: 0, total: 0, earned: 0, points: 0 };
      bucket[key].total++;
      bucket[key].points += weight;
      if (isCorrect) {
        bucket[key].correct++;
        bucket[key].earned += weight;
      }
    }

    detail.push({
      questionId: q.id,
      optionIds,
      isCorrect,
      points: isCorrect ? weight : 0,
      weight,
    });
  }

  const earnedPoints = round2(earned);
  const maxPoints = round2(points);

  return {
    correct,
    total: questions.length,
    earned: earnedPoints,
    points: maxPoints,
    passed: maxPoints > 0 && earnedPoints + 1e-9 >= PASS_RATIO * maxPoints,
    byModule,
    bySubmodule,
    answers: detail,
  };
}
