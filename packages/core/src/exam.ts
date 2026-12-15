import { createRng, pickRandom, shuffle } from "./rng";
import type { ExamQuestion, ExamResult, QuestionKind } from "./types";

export interface ExamTemplateSlot {
  moduleCode: string;
  submoduleCode: string;
  count: number;
  kind?: QuestionKind;
}

/**
 * Official distribution of the 40 questions, per France Éducation International
 * (manuel du candidat). Keys are submodule codes; each entry says how many
 * questions that submodule contributes to the exam.
 */
export const EXAM_TEMPLATE: readonly ExamTemplateSlot[] = [
  { moduleCode: "valeurs", submoduleCode: "valeurs-symboles", count: 3 },
  { moduleCode: "valeurs", submoduleCode: "valeurs-laicite", count: 2 },
  { moduleCode: "valeurs", submoduleCode: "valeurs-situations", count: 6, kind: "SITUATION" },
  { moduleCode: "institutions", submoduleCode: "democratie-vote", count: 3 },
  { moduleCode: "institutions", submoduleCode: "organisation-republique", count: 2 },
  { moduleCode: "institutions", submoduleCode: "institutions-europeennes", count: 1 },
  { moduleCode: "droits", submoduleCode: "droits-fondamentaux", count: 2 },
  { moduleCode: "droits", submoduleCode: "obligations-devoirs", count: 3 },
  { moduleCode: "droits", submoduleCode: "droits-situations", count: 6, kind: "SITUATION" },
  { moduleCode: "histoire", submoduleCode: "histoire", count: 3 },
  { moduleCode: "histoire", submoduleCode: "geographie", count: 3 },
  { moduleCode: "histoire", submoduleCode: "patrimoine", count: 2 },
  { moduleCode: "vivre", submoduleCode: "demarches", count: 1 },
  { moduleCode: "vivre", submoduleCode: "sante", count: 1 },
  { moduleCode: "vivre", submoduleCode: "emploi", count: 1 },
  { moduleCode: "vivre", submoduleCode: "parentalite", count: 1 },
];

export const SITUATION_SUBMODULE_CODES = ["valeurs-situations", "droits-situations"] as const;

export function isSituationSubmodule(submoduleCode: string): boolean {
  return (SITUATION_SUBMODULE_CODES as readonly string[]).includes(submoduleCode);
}

export const EXAM_QUESTION_COUNT = 40;
export const EXAM_DURATION_SEC = 45 * 60;
export const PASS_RATIO = 0.8;

/**
 * Scale a quota template to a target question count using the largest-remainder
 * method. Remainder ties are broken by the slot's original order, so the result
 * is deterministic.
 */
export function scaleTemplate(
  template: readonly ExamTemplateSlot[],
  target: number,
): ExamTemplateSlot[] {
  const safeTarget = Math.max(0, Math.floor(target));
  if (template.length === 0 || safeTarget === 0) return [];

  const baseTotal = template.reduce((sum, slot) => sum + Math.max(0, slot.count), 0);
  const shares = template.map((slot, index) => {
    const exact =
      baseTotal > 0
        ? (Math.max(0, slot.count) * safeTarget) / baseTotal
        : safeTarget / template.length;
    const floor = Math.floor(exact);
    return { index, floor, remainder: exact - floor };
  });

  let remaining = safeTarget - shares.reduce((sum, share) => sum + share.floor, 0);
  const byRemainder = [...shares].sort(
    (a, b) => b.remainder - a.remainder || a.index - b.index,
  );
  const extras = new Map<number, number>();
  for (let i = 0; remaining > 0; i = (i + 1) % byRemainder.length) {
    const { index } = byRemainder[i];
    extras.set(index, (extras.get(index) ?? 0) + 1);
    remaining--;
  }

  return template.map((slot, index) => ({
    ...slot,
    count: shares[index].floor + (extras.get(index) ?? 0),
  }));
}

export interface BuildExamOptions {
  seed?: number;
  length?: number;
  template?: readonly ExamTemplateSlot[];
}

/**
 * Build an exam honoring per-submodule quotas. Defaults to the official
 * 40-question template scaled to `length`. Falls back to same-module questions,
 * then any unused question, so a partially filled content base still produces
 * a playable exam.
 */
export function buildExam(
  questions: readonly ExamQuestion[],
  options: BuildExamOptions = {},
): ExamQuestion[] {
  const { seed = Date.now() % 2 ** 31, length = EXAM_QUESTION_COUNT, template } = options;
  const safeLength = Math.max(0, Math.floor(length));
  const slots = template ?? scaleTemplate(EXAM_TEMPLATE, safeLength);
  const rng = createRng(seed);
  const used = new Set<string>();
  const picked: ExamQuestion[] = [];

  const take = (pool: ExamQuestion[], count: number): ExamQuestion[] => {
    const available = pool.filter((q) => !used.has(q.id));
    const chosen = pickRandom(available, count, rng);
    for (const q of chosen) used.add(q.id);
    return chosen;
  };

  for (const slot of slots) {
    const exact = questions.filter(
      (q) =>
        q.submoduleCode === slot.submoduleCode &&
        !used.has(q.id) &&
        (!slot.kind || q.kind === slot.kind),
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

  if (picked.length < safeLength) {
    picked.push(...take(questions.slice(), safeLength - picked.length));
  }

  return shuffle(picked, rng).slice(0, safeLength);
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

export interface ScoreExamOptions {
  passRatio?: number;
}

export function scoreExam(
  questions: readonly ExamQuestion[],
  answers: Readonly<Record<string, readonly string[] | undefined>>,
  options: ScoreExamOptions = {},
): ExamResult {
  const passRatio = options.passRatio ?? PASS_RATIO;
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
    passed: maxPoints > 0 && earnedPoints + 1e-9 >= passRatio * maxPoints,
    byModule,
    bySubmodule,
    answers: detail,
  };
}
