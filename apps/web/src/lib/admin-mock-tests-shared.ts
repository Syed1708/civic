import {
  EXAM_DURATION_SEC,
  EXAM_QUESTION_COUNT,
  PASS_RATIO,
  isSituationSubmodule,
  type ExamTemplateSlot,
} from "@civic/core";

export const MAX_GENERATE_COUNT = 50;

export interface MockTestFormValues {
  questionCount: number;
  durationMin: number;
  passPercent: number;
  isActive: boolean;
}

export interface MockTestQuotaRow {
  moduleCode: string;
  submoduleCode: string;
  labelFr: string;
  quota: number;
  available: number;
}

export interface MockTestItemRow {
  id: string;
  order: number;
  isActive: boolean;
  questionCount: number;
}

export function mockTestValuesFromConfig(config: {
  questionCount: number;
  durationSec: number;
  passRatio: number;
  isActive: boolean;
}): MockTestFormValues {
  return {
    questionCount: config.questionCount,
    durationMin: Math.round(config.durationSec / 60),
    passPercent: Math.round(config.passRatio * 100),
    isActive: config.isActive,
  };
}

export function officialExamDefaults(): MockTestFormValues {
  return {
    questionCount: EXAM_QUESTION_COUNT,
    durationMin: Math.round(EXAM_DURATION_SEC / 60),
    passPercent: Math.round(PASS_RATIO * 100),
    isActive: true,
  };
}

export function quotaRowsToTemplate(rows: MockTestQuotaRow[]): ExamTemplateSlot[] {
  return rows.map((row) => ({
    moduleCode: row.moduleCode,
    submoduleCode: row.submoduleCode,
    count: row.quota,
    ...(isSituationSubmodule(row.submoduleCode) ? { kind: "SITUATION" as const } : {}),
  }));
}

export function passMarkFor(questionCount: number, passRatio: number): number {
  if (questionCount <= 0) return 0;
  return Math.ceil(questionCount * passRatio - 1e-9);
}
