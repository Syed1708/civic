import type { TranslationKey } from "@civic/i18n";

export const REPORT_REASONS = ["WRONG_ANSWER", "TYPO", "TRANSLATION", "OTHER"] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export function isReportReason(value: unknown): value is ReportReason {
  return typeof value === "string" && (REPORT_REASONS as readonly string[]).includes(value);
}

export const REPORT_REASON_KEYS: Record<ReportReason, TranslationKey> = {
  WRONG_ANSWER: "report.reasonWrongAnswer",
  TYPO: "report.reasonTypo",
  TRANSLATION: "report.reasonTranslation",
  OTHER: "report.reasonOther",
};

export const REPORT_STATUSES = ["OPEN", "RESOLVED", "DISMISSED"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export function isReportStatus(value: unknown): value is ReportStatus {
  return typeof value === "string" && (REPORT_STATUSES as readonly string[]).includes(value);
}

export const REPORT_FILTER_KEYS: Record<ReportStatus, TranslationKey> = {
  OPEN: "admin.reportsFilterOpen",
  RESOLVED: "admin.reportsFilterResolved",
  DISMISSED: "admin.reportsFilterDismissed",
};

export const REPORT_STATUS_KEYS: Record<ReportStatus, TranslationKey> = {
  OPEN: "admin.reportStatusOpen",
  RESOLVED: "admin.reportStatusResolved",
  DISMISSED: "admin.reportStatusDismissed",
};

export const REPORT_MESSAGE_MIN = 10;
export const REPORT_MESSAGE_MAX = 1000;
