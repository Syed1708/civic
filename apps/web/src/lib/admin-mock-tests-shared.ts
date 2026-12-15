import { isSituationSubmodule, type ExamTemplateSlot } from "@civic/core";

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

export function defaultsForExamCode(code: string): MockTestFormValues {
  if (code === "CSP") return { questionCount: 20, durationMin: 30, passPercent: 80, isActive: true };
  if (code === "CR") return { questionCount: 30, durationMin: 40, passPercent: 80, isActive: true };
  return { questionCount: 40, durationMin: 45, passPercent: 80, isActive: true };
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
