import type { TranslationKey } from "@civic/i18n";

export const REPORT_REASONS = ["WRONG_ANSWER", "TYPO", "TRANSLATION", "OTHER"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export const REPORT_REASON_KEYS: Record<ReportReason, TranslationKey> = {
  WRONG_ANSWER: "report.reasonWrongAnswer",
  TYPO: "report.reasonTypo",
  TRANSLATION: "report.reasonTranslation",
  OTHER: "report.reasonOther",
};

export const REPORT_MESSAGE_MIN = 10;
export const REPORT_MESSAGE_MAX = 1000;
