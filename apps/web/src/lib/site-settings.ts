import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";

export const UI_LANGUAGES: Lang[] = ["fr", "bn", "en", "ar", "ps"];
export const QUESTION_LANGUAGES = ["bn", "en", "ar", "ps"] as const;

export type QuestionHelpLanguage = (typeof QUESTION_LANGUAGES)[number];

export interface SiteSettings {
  defaultUiLanguage: Lang;
  defaultQuestionLanguage: QuestionHelpLanguage;
  defaultDailyGoal: number;
  defaultShowFrench: boolean;
  defaultShowTranslation: boolean;
  registrationEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  announcementEnabled: boolean;
  announcement: string | null;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  defaultUiLanguage: "bn",
  defaultQuestionLanguage: "bn",
  defaultDailyGoal: 20,
  defaultShowFrench: true,
  defaultShowTranslation: true,
  registrationEnabled: true,
  maintenanceMode: false,
  maintenanceMessage: null,
  announcementEnabled: false,
  announcement: null,
};

export interface SiteSettingsInput {
  defaultUiLanguage?: unknown;
  defaultQuestionLanguage?: unknown;
  defaultDailyGoal?: unknown;
  defaultShowFrench?: unknown;
  defaultShowTranslation?: unknown;
  registrationEnabled?: unknown;
  maintenanceMode?: unknown;
  maintenanceMessage?: unknown;
  announcementEnabled?: unknown;
  announcement?: unknown;
}

export function validateSiteSettings(payload: SiteSettingsInput): string | null {
  if (!UI_LANGUAGES.includes(payload.defaultUiLanguage as Lang)) {
    return "La langue d'interface par défaut est invalide.";
  }
  if (
    !QUESTION_LANGUAGES.includes(payload.defaultQuestionLanguage as QuestionHelpLanguage)
  ) {
    return "La langue d'aide par défaut est invalide.";
  }
  if (
    typeof payload.defaultDailyGoal !== "number" ||
    !Number.isInteger(payload.defaultDailyGoal) ||
    payload.defaultDailyGoal < 5 ||
    payload.defaultDailyGoal > 200
  ) {
    return "L'objectif quotidien par défaut doit être un entier entre 5 et 200.";
  }
  const booleans: [string, unknown][] = [
    ["defaultShowFrench", payload.defaultShowFrench],
    ["defaultShowTranslation", payload.defaultShowTranslation],
    ["registrationEnabled", payload.registrationEnabled],
    ["maintenanceMode", payload.maintenanceMode],
    ["announcementEnabled", payload.announcementEnabled],
  ];
  for (const [, value] of booleans) {
    if (typeof value !== "boolean") return "Réglage booléen invalide.";
  }

  if (
    payload.maintenanceMessage != null &&
    (typeof payload.maintenanceMessage !== "string" || payload.maintenanceMessage.length > 1000)
  ) {
    return "Le message de maintenance est trop long (1000 caractères maximum).";
  }
  if (
    payload.announcement != null &&
    (typeof payload.announcement !== "string" || payload.announcement.length > 1000)
  ) {
    return "L'annonce est trop longue (1000 caractères maximum).";
  }
  if (
    payload.announcementEnabled === true &&
    (typeof payload.announcement !== "string" || !payload.announcement.trim())
  ) {
    return "Rédigez le texte de l'annonce avant de l'activer.";
  }
  return null;
}

export async function getSiteSettings(): Promise<SiteSettings> {
  const row = await prisma.siteSetting.findUnique({ where: { id: "default" } });
  if (!row) return DEFAULT_SITE_SETTINGS;

  return {
    defaultUiLanguage: UI_LANGUAGES.includes(row.defaultUiLanguage as Lang)
      ? (row.defaultUiLanguage as Lang)
      : "bn",
    defaultQuestionLanguage: QUESTION_LANGUAGES.includes(
      row.defaultQuestionLanguage as QuestionHelpLanguage,
    )
      ? (row.defaultQuestionLanguage as QuestionHelpLanguage)
      : "bn",
    defaultDailyGoal: row.defaultDailyGoal,
    defaultShowFrench: row.defaultShowFrench,
    defaultShowTranslation: row.defaultShowTranslation,
    registrationEnabled: row.registrationEnabled,
    maintenanceMode: row.maintenanceMode,
    maintenanceMessage: row.maintenanceMessage,
    announcementEnabled: row.announcementEnabled,
    announcement: row.announcement,
  };
}

export async function updateSiteSettings(
  payload: SiteSettingsInput,
  updatedBy: string | null,
) {
  const data = {
    defaultUiLanguage: payload.defaultUiLanguage as string,
    defaultQuestionLanguage: payload.defaultQuestionLanguage as string,
    defaultDailyGoal: payload.defaultDailyGoal as number,
    defaultShowFrench: Boolean(payload.defaultShowFrench),
    defaultShowTranslation: Boolean(payload.defaultShowTranslation),
    registrationEnabled: Boolean(payload.registrationEnabled),
    maintenanceMode: Boolean(payload.maintenanceMode),
    maintenanceMessage:
      typeof payload.maintenanceMessage === "string" && payload.maintenanceMessage.trim()
        ? payload.maintenanceMessage.trim()
        : null,
    announcementEnabled: Boolean(payload.announcementEnabled),
    announcement:
      typeof payload.announcement === "string" && payload.announcement.trim()
        ? payload.announcement.trim()
        : null,
    updatedBy,
  };

  return prisma.siteSetting.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });
}
