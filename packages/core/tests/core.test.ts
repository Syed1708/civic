import { describe, expect, it } from "vitest";
import {
  buildExam,
  createSession,
  currentQuestionId,
  canSkip,
  answerCurrent,
  skipCurrent,
  advance,
  sessionAnswerMap,
  scoreExam,
  gradeAnswer,
  displayPair,
  resolve,
  isRtl,
  scheduleReview,
  qualityFromAnswer,
  formatClock,
  formatPoints,
  percent,
  EXAM_TEMPLATE,
  PASS_RATIO,
  scaleTemplate,
} from "../src/index";
import type { ExamQuestion, Localized, ProgressState } from "../src/types";

function localized(fr: string): Localized {
  return { fr, bn: `bn:${fr}`, en: `en:${fr}`, ar: `ar:${fr}` };
}

function makeQuestions(): ExamQuestion[] {
  const questions: ExamQuestion[] = [];
  for (const slot of EXAM_TEMPLATE) {
    // Two extra per slot so sampling has room to choose.
    for (let i = 0; i < slot.count + 2; i++) {
      const id = `${slot.submoduleCode}-${i}`;
      questions.push({
        id,
        kind: "kind" in slot ? "SITUATION" : "KNOWLEDGE",
        type: "SINGLE_CHOICE",
        moduleCode: slot.moduleCode,
        submoduleCode: slot.submoduleCode,
        text: localized(`Question ${id}`),
        explanation: localized(`Explanation ${id}`),
        media: [],
        options: [
          { id: `${id}-a`, ord: 1, isCorrect: true, text: localized("Correct") },
          { id: `${id}-b`, ord: 2, isCorrect: false, text: localized("Wrong") },
          { id: `${id}-c`, ord: 3, isCorrect: false, text: localized("Wrong") },
          { id: `${id}-d`, ord: 4, isCorrect: false, text: localized("Wrong") },
        ],
      });
    }
  }
  return questions;
}

const allQuestions = makeQuestions();

describe("buildExam", () => {
  it("returns exactly 40 unique questions", () => {
    const exam = buildExam(allQuestions, { seed: 42 });
    expect(exam).toHaveLength(40);
    expect(new Set(exam.map((q) => q.id)).size).toBe(40);
  });

  it("honours the official per-submodule distribution", () => {
    const exam = buildExam(allQuestions, { seed: 7 });
    for (const slot of EXAM_TEMPLATE) {
      const count = exam.filter((q) => q.submoduleCode === slot.submoduleCode).length;
      expect(count, `${slot.submoduleCode} should contribute ${slot.count}`).toBe(slot.count);
    }
  });

  it("matches the official module totals", () => {
    const exam = buildExam(allQuestions, { seed: 99 });
    const perModule = exam.reduce<Record<string, number>>((acc, q) => {
      acc[q.moduleCode] = (acc[q.moduleCode] ?? 0) + 1;
      return acc;
    }, {});
    expect(perModule).toEqual({
      valeurs: 11,
      institutions: 6,
      droits: 11,
      histoire: 8,
      vivre: 4,
    });
  });

  it("is deterministic for a given seed and varies across seeds", () => {
    const a = buildExam(allQuestions, { seed: 123 }).map((q) => q.id);
    const b = buildExam(allQuestions, { seed: 123 }).map((q) => q.id);
    const c = buildExam(allQuestions, { seed: 124 }).map((q) => q.id);
    expect(a).toEqual(b);
    expect(a).not.toEqual(c);
  });

  it("still returns a playable exam when content is thin", () => {
    const thin = allQuestions.filter((q) => q.submoduleCode === "histoire");
    const exam = buildExam(thin, { seed: 5 });
    expect(exam.length).toBeGreaterThan(0);
    expect(new Set(exam.map((q) => q.id)).size).toBe(exam.length);
  });

  it("builds scaled 20 and 30 question exams", () => {
    for (const target of [20, 30]) {
      const exam = buildExam(allQuestions, { seed: 42, length: target });
      expect(exam).toHaveLength(target);
      expect(new Set(exam.map((q) => q.id)).size).toBe(target);
      for (const slot of scaleTemplate(EXAM_TEMPLATE, target)) {
        const count = exam.filter((q) => q.submoduleCode === slot.submoduleCode).length;
        expect(count, `${slot.submoduleCode} should contribute ${slot.count}`).toBe(slot.count);
      }
    }
  });

  it("accepts a custom template", () => {
    const template = [{ moduleCode: "histoire", submoduleCode: "histoire", count: 5 }];
    const exam = buildExam(allQuestions, { seed: 1, length: 5, template });
    expect(exam).toHaveLength(5);
    expect(exam.every((q) => q.submoduleCode === "histoire")).toBe(true);
  });
});

describe("scaleTemplate", () => {
  it("keeps the official template unchanged at 40", () => {
    const scaled = scaleTemplate(EXAM_TEMPLATE, 40);
    expect(scaled.map((slot) => slot.count)).toEqual(EXAM_TEMPLATE.map((slot) => slot.count));
  });

  it("scales to 20 and 30 with exact totals", () => {
    for (const target of [20, 30]) {
      const scaled = scaleTemplate(EXAM_TEMPLATE, target);
      expect(scaled.reduce((sum, slot) => sum + slot.count, 0)).toBe(target);
      expect(scaled.every((slot) => slot.count >= 0)).toBe(true);
    }
  });

  it("breaks remainder ties deterministically by slot order", () => {
    const even = [
      { moduleCode: "m", submoduleCode: "a", count: 1 },
      { moduleCode: "m", submoduleCode: "b", count: 1 },
      { moduleCode: "m", submoduleCode: "c", count: 1 },
    ];
    expect(scaleTemplate(even, 2).map((slot) => slot.count)).toEqual([1, 1, 0]);
    expect(scaleTemplate(even, 4).map((slot) => slot.count)).toEqual([2, 1, 1]);
  });

  it("preserves slot metadata and handles empty targets", () => {
    const scaled = scaleTemplate(EXAM_TEMPLATE, 20);
    expect(scaled.find((slot) => slot.submoduleCode === "valeurs-situations")?.kind).toBe(
      "SITUATION",
    );
    expect(scaleTemplate(EXAM_TEMPLATE, 0)).toEqual([]);
    expect(scaleTemplate([], 20)).toEqual([]);
  });

  it("distributes evenly when all quotas are zero", () => {
    const zeros = [
      { moduleCode: "m", submoduleCode: "a", count: 0 },
      { moduleCode: "m", submoduleCode: "b", count: 0 },
    ];
    expect(scaleTemplate(zeros, 5).map((slot) => slot.count)).toEqual([3, 2]);
  });
});

describe("scoreExam", () => {
  const exam = buildExam(allQuestions, { seed: 11 });
  const correctAnswers = Object.fromEntries(exam.map((q) => [q.id, [q.options[0].id]]));

  it("passes at 32/40 and fails at 31", () => {
    const pass = { ...correctAnswers };
    delete pass[exam[0].id];
    delete pass[exam[1].id];
    delete pass[exam[2].id];
    delete pass[exam[3].id];
    delete pass[exam[4].id];
    delete pass[exam[5].id];
    delete pass[exam[6].id];
    delete pass[exam[7].id];
    expect(scoreExam(exam, pass).correct).toBe(32);
    expect(scoreExam(exam, pass).passed).toBe(true);

    const fail = { ...pass };
    delete fail[exam[8].id];
    expect(scoreExam(exam, fail).correct).toBe(31);
    expect(scoreExam(exam, fail).passed).toBe(false);
  });

  it("honours a custom pass ratio", () => {
    const pass = { ...correctAnswers };
    for (let i = 0; i < 8; i++) delete pass[exam[i].id];
    expect(scoreExam(exam, pass).passed).toBe(true);
    expect(scoreExam(exam, pass, { passRatio: 0.85 }).passed).toBe(false);
    expect(scoreExam(exam, pass, { passRatio: 0.75 }).passed).toBe(true);
  });

  it("treats unanswered and non-existent options as wrong", () => {
    const result = scoreExam(exam, { [exam[0].id]: ["does-not-exist"] });
    expect(result.correct).toBe(0);
    expect(result.answers[0].isCorrect).toBe(false);
  });

  it("scores multiple-choice as an exact set match", () => {
    const [first] = exam;
    const multi = {
      ...first,
      type: "MULTIPLE_CHOICE" as const,
      options: first.options.map((o, i) => ({ ...o, isCorrect: i < 2 })),
    };
    const rest = exam.slice(1);
    const withMulti = [multi, ...rest];
    const correctIds = multi.options.filter((o) => o.isCorrect).map((o) => o.id);

    expect(scoreExam(withMulti, { [multi.id]: correctIds }).answers[0].isCorrect).toBe(true);
    expect(
      scoreExam(withMulti, { [multi.id]: [correctIds[0]] }).answers[0].isCorrect,
    ).toBe(false);
    expect(
      scoreExam(withMulti, { [multi.id]: [...correctIds, first.options[2].id] }).answers[0]
        .isCorrect,
    ).toBe(false);
  });

  it("breaks results down by module", () => {
    const result = scoreExam(exam, correctAnswers);
    expect(result.byModule.valeurs).toEqual({ correct: 11, total: 11, earned: 11, points: 11 });
    expect(result.byModule.vivre).toEqual({ correct: 4, total: 4, earned: 4, points: 4 });
  });

  it("weights questions by their points", () => {
    const [a, b] = makeQuestions();
    const pair: ExamQuestion[] = [
      { ...a, id: "half-a", points: 0.5 },
      { ...b, id: "half-b", points: 0.5 },
    ];
    const aId = pair[0].options[0].id;
    const bId = pair[1].options[0].id;

    const one = scoreExam(pair, { "half-a": [aId] });
    expect(one.correct).toBe(1);
    expect(one.earned).toBe(0.5);
    expect(one.points).toBe(1);
    expect(one.passed).toBe(false);

    const both = scoreExam(pair, { "half-a": [aId], "half-b": [bId] });
    expect(both.correct).toBe(2);
    expect(both.earned).toBe(1);
    expect(both.points).toBe(1);
    expect(both.passed).toBe(true);
  });

  it("mixes whole and half points", () => {
    const [a, b] = makeQuestions();
    const pair: ExamQuestion[] = [
      { ...a, id: "whole", points: 1 },
      { ...b, id: "half", points: 0.5 },
    ];
    const aId = pair[0].options[0].id;
    const bId = pair[1].options[0].id;

    const partial = scoreExam(pair, { whole: [aId] });
    expect(partial.earned).toBe(1);
    expect(partial.points).toBe(1.5);
    expect(partial.passed).toBe(false);

    const full = scoreExam(pair, { whole: [aId], half: [bId] });
    expect(full.earned).toBe(1.5);
    expect(full.points).toBe(1.5);
    expect(full.passed).toBe(true);
  });

  it("uses gradeAnswer for exact-set grading", () => {
    const [q] = makeQuestions();
    const multi = {
      ...q,
      options: q.options.map((option, index) => ({ ...option, isCorrect: index < 2 })),
    };
    const ids = multi.options.filter((option) => option.isCorrect).map((option) => option.id);

    expect(gradeAnswer(multi, ids)).toBe(true);
    expect(gradeAnswer(multi, [ids[0]])).toBe(false);
    expect(gradeAnswer(multi, [...ids, multi.options[2].id])).toBe(false);
    expect(gradeAnswer(multi, [])).toBe(false);
  });

  it("records earned points per answer", () => {
    const [q] = makeQuestions();
    const tracked = { ...q, id: "tracked", points: 0.5 };
    const result = scoreExam([tracked], { tracked: [tracked.options[0].id] });
    expect(result.answers[0]).toMatchObject({
      questionId: "tracked",
      points: 0.5,
      weight: 0.5,
    });
  });
});

describe("exam session", () => {
  const ids = ["q1", "q2", "q3", "q4"];
  const config = { durationSec: 45 * 60, now: 1_000_000 };

  it("progresses forward and cannot revisit an answered question", () => {
    let session = createSession(ids, config);
    expect(currentQuestionId(session)).toBe("q1");
    session = advance(answerCurrent(session, ["q1-a"]));
    expect(currentQuestionId(session)).toBe("q2");
    session = advance(answerCurrent(session, []));
    expect(currentQuestionId(session)).toBe("q3");
    expect(session.order.indexOf("q1")).toBe(0);
    expect(session.answers).toHaveProperty("q1");
  });

  it("re-queues a skipped question at the end, once", () => {
    let session = createSession(ids, config);
    session = skipCurrent(session);
    expect(session.skipped).toEqual(["q1"]);
    expect(currentQuestionId(session)).toBe("q2");
    expect(canSkip({ ...session, queue: ["q1"] })).toBe(false);

    session = advance(answerCurrent(session, ["q2-a"]));
    session = advance(answerCurrent(session, ["q3-a"]));
    session = advance(answerCurrent(session, ["q4-a"]));
    session = advance(session);
    expect(currentQuestionId(session)).toBe("q1");
  });

  it("finishes when every question is answered", () => {
    let session = createSession(ids, config);
    for (const id of ids) session = advance(answerCurrent(session, [`${id}-a`]));
    session = advance(session);
    expect(session.finishedAt).not.toBeNull();
    expect(Object.keys(sessionAnswerMap(session))).toHaveLength(4);
  });

  it("counts a validated-empty answer as missing", () => {
    let session = createSession(ids, config);
    session = advance(answerCurrent(session, []));
    expect(sessionAnswerMap(session).q1).toEqual([]);
  });
});

describe("language", () => {
  const text: Localized = { fr: "Liberté", bn: "স্বাধীনতা", ar: "حرية" };

  it("resolves the requested language and falls back to French", () => {
    expect(resolve(text, "bn")).toBe("স্বাধীনতা");
    expect(resolve(text, "en")).toBe("Liberté");
  });

  it("shows French plus the chosen translation", () => {
    const pair = displayPair(text, {
      uiLanguage: "bn",
      questionLanguage: "ar",
      showFrench: true,
      showTranslation: true,
    });
    expect(pair.map((p) => p.lang)).toEqual(["fr", "ar"]);
  });

  it("can hide the French line", () => {
    const pair = displayPair(text, {
      uiLanguage: "en",
      questionLanguage: "bn",
      showFrench: false,
      showTranslation: true,
    });
    expect(pair).toHaveLength(1);
    expect(pair[0].lang).toBe("bn");
  });

  it("knows right-to-left scripts", () => {
    expect(isRtl("ar")).toBe(true);
    expect(isRtl("ps")).toBe(true);
    expect(isRtl("bn")).toBe(false);
  });
});

describe("spaced repetition", () => {
  it("resets the interval after a wrong answer", () => {
    const next = scheduleReview(
      { easeFactor: 2.5, interval: 10, repetitions: 3, nextReviewAt: null },
      1,
    );
    expect(next.repetitions).toBe(0);
    expect(next.interval).toBe(1);
  });

  it("grows the interval on repeated correct answers", () => {
    let state: ProgressState = {
      easeFactor: 2.5,
      interval: 0,
      repetitions: 0,
      nextReviewAt: null,
    };
    state = scheduleReview(state, 5);
    expect(state.interval).toBe(1);
    state = scheduleReview(state, 5);
    expect(state.interval).toBe(6);
    state = scheduleReview(state, 5);
    expect(state.interval).toBeGreaterThan(6);
  });

  it("grades fast correct answers higher", () => {
    expect(qualityFromAnswer(true, 1000)).toBe(5);
    expect(qualityFromAnswer(true, 19_000)).toBe(4);
    expect(qualityFromAnswer(false, 1000)).toBe(1);
  });
});

describe("official constants", () => {
  it("requires 80% of the points and 40 questions", () => {
    expect(PASS_RATIO).toBe(0.8);
    expect(EXAM_TEMPLATE.reduce((sum, slot) => sum + slot.count, 0)).toBe(40);
  });
});

describe("format helpers", () => {
  it("formats a countdown clock", () => {
    expect(formatClock(0)).toBe("00:00");
    expect(formatClock(65)).toBe("01:05");
    expect(formatClock(2700)).toBe("45:00");
    expect(formatClock(-12)).toBe("00:00");
    expect(formatClock(59.9)).toBe("00:59");
  });

  it("computes rounded percentages and handles zero totals", () => {
    expect(percent(1, 3)).toBe(33);
    expect(percent(2, 3)).toBe(67);
    expect(percent(5, 0)).toBe(0);
  });

  it("formats whole and fractional points", () => {
    expect(formatPoints(40)).toBe("40");
    expect(formatPoints(1.5)).toBe("1.5");
    expect(formatPoints(0.25)).toBe("0.25");
    expect(formatPoints(1.234)).toBe("1.23");
  });
});
