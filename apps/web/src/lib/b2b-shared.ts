import type { TranslationKey } from "@civic/i18n";

export const LEAD_STATUSES = ["NEW", "CONTACTED", "QUOTED", "WON", "LOST"] as const;
export type LeadStatus = (typeof LEAD_STATUSES)[number];

export function isLeadStatus(value: unknown): value is LeadStatus {
  return typeof value === "string" && (LEAD_STATUSES as readonly string[]).includes(value);
}

export const LEAD_STATUS_KEYS: Record<LeadStatus, TranslationKey> = {
  NEW: "admin.leadStatusNew",
  CONTACTED: "admin.leadStatusContacted",
  QUOTED: "admin.leadStatusQuoted",
  WON: "admin.leadStatusWon",
  LOST: "admin.leadStatusLost",
};

export const B2B_LIMITS = {
  orgName: { min: 2, max: 160 },
  contactName: { min: 2, max: 120 },
  emailMax: 254,
  phoneMax: 40,
  learnersMax: 100000,
  message: { min: 10, max: 2000 },
} as const;

export function isValidLeadEmail(value: string): boolean {
  return value.length <= B2B_LIMITS.emailMax && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
}
