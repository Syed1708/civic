import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import type { TranslationKey } from "@civic/i18n";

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
  pageExamGuideEnabled: boolean;
  pageAnswersEnabled: boolean;
  pageResourcesEnabled: boolean;
  pageOrganismesEnabled: boolean;
  pageAboutEnabled: boolean;
  pageChangelogEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string | null;
  announcementEnabled: boolean;
  announcement: string | null;
  legalPublisherName: string | null;
  legalPublisherAddress: string | null;
  legalPublisherSiret: string | null;
  legalPublicationDirector: string | null;
  legalContactEmail: string | null;
  legalHostName: string | null;
  legalHostAddress: string | null;
  legalHostPhone: string | null;
  legalMediatorName: string | null;
  legalMediatorWebsite: string | null;
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  defaultUiLanguage: "bn",
  defaultQuestionLanguage: "bn",
  defaultDailyGoal: 20,
  defaultShowFrench: true,
  defaultShowTranslation: true,
  registrationEnabled: true,
  pageExamGuideEnabled: true,
  pageAnswersEnabled: true,
  pageResourcesEnabled: true,
  pageOrganismesEnabled: true,
  pageAboutEnabled: true,
  pageChangelogEnabled: true,
  maintenanceMode: false,
  maintenanceMessage: null,
  announcementEnabled: false,
  announcement: null,
  legalPublisherName: null,
  legalPublisherAddress: null,
  legalPublisherSiret: null,
  legalPublicationDirector: null,
  legalContactEmail: null,
  legalHostName: null,
  legalHostAddress: null,
  legalHostPhone: null,
  legalMediatorName: null,
  legalMediatorWebsite: null,
};

export interface SiteSettingsInput {
  defaultUiLanguage?: unknown;
  defaultQuestionLanguage?: unknown;
  defaultDailyGoal?: unknown;
  defaultShowFrench?: unknown;
  defaultShowTranslation?: unknown;
  registrationEnabled?: unknown;
  pageExamGuideEnabled?: unknown;
  pageAnswersEnabled?: unknown;
  pageResourcesEnabled?: unknown;
  pageOrganismesEnabled?: unknown;
  pageAboutEnabled?: unknown;
  pageChangelogEnabled?: unknown;
  maintenanceMode?: unknown;
  maintenanceMessage?: unknown;
  announcementEnabled?: unknown;
  announcement?: unknown;
  legalPublisherName?: unknown;
  legalPublisherAddress?: unknown;
  legalPublisherSiret?: unknown;
  legalPublicationDirector?: unknown;
  legalContactEmail?: unknown;
  legalHostName?: unknown;
  legalHostAddress?: unknown;
  legalHostPhone?: unknown;
  legalMediatorName?: unknown;
  legalMediatorWebsite?: unknown;
}

export const LEGAL_SETTING_FIELDS = [
  "legalPublisherName",
  "legalPublisherAddress",
  "legalPublisherSiret",
  "legalPublicationDirector",
  "legalContactEmail",
  "legalHostName",
  "legalHostAddress",
  "legalHostPhone",
  "legalMediatorName",
  "legalMediatorWebsite",
] as const;

export function validateSiteSettings(
  payload: SiteSettingsInput,
  t: (key: TranslationKey) => string,
): string | null {
  if (!UI_LANGUAGES.includes(payload.defaultUiLanguage as Lang)) {
    return t("error.invalidUiLanguage");
  }
  if (
    !QUESTION_LANGUAGES.includes(payload.defaultQuestionLanguage as QuestionHelpLanguage)
  ) {
    return t("error.invalidQuestionLanguage");
  }
  if (
    typeof payload.defaultDailyGoal !== "number" ||
    !Number.isInteger(payload.defaultDailyGoal) ||
    payload.defaultDailyGoal < 5 ||
    payload.defaultDailyGoal > 200
  ) {
    return t("admin.defaultGoalError");
  }
  const booleans: [string, unknown][] = [
    ["defaultShowFrench", payload.defaultShowFrench],
    ["defaultShowTranslation", payload.defaultShowTranslation],
    ["registrationEnabled", payload.registrationEnabled],
    ["maintenanceMode", payload.maintenanceMode],
    ["announcementEnabled", payload.announcementEnabled],
  ];
  for (const [, value] of booleans) {
    if (typeof value !== "boolean") return t("error.booleanSetting");
  }
  const pageFlags = [
    payload.pageExamGuideEnabled,
    payload.pageAnswersEnabled,
    payload.pageResourcesEnabled,
    payload.pageOrganismesEnabled,
    payload.pageAboutEnabled,
    payload.pageChangelogEnabled,
  ];
  for (const value of pageFlags) {
    if (value !== undefined && typeof value !== "boolean") {
      return t("error.booleanSetting");
    }
  }

  if (
    payload.maintenanceMessage != null &&
    (typeof payload.maintenanceMessage !== "string" || payload.maintenanceMessage.length > 1000)
  ) {
    return t("error.maintenanceMessageTooLong");
  }
  if (
    payload.announcement != null &&
    (typeof payload.announcement !== "string" || payload.announcement.length > 1000)
  ) {
    return t("error.announcementTooLong");
  }
  if (
    payload.announcementEnabled === true &&
    (typeof payload.announcement !== "string" || !payload.announcement.trim())
  ) {
    return t("admin.announcementRequired");
  }
  for (const field of LEGAL_SETTING_FIELDS) {
    const value = payload[field];
    if (value != null && (typeof value !== "string" || value.length > 1000)) {
      return t("error.legalFieldTooLong");
    }
  }
  if (
    typeof payload.legalContactEmail === "string" &&
    payload.legalContactEmail.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.legalContactEmail.trim())
  ) {
    return t("error.invalidLegalEmail");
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
    pageExamGuideEnabled: row.pageExamGuideEnabled,
    pageAnswersEnabled: row.pageAnswersEnabled,
    pageResourcesEnabled: row.pageResourcesEnabled,
    pageOrganismesEnabled: row.pageOrganismesEnabled,
    pageAboutEnabled: row.pageAboutEnabled,
    pageChangelogEnabled: row.pageChangelogEnabled,
    maintenanceMode: row.maintenanceMode,
    maintenanceMessage: row.maintenanceMessage,
    announcementEnabled: row.announcementEnabled,
    announcement: row.announcement,
    legalPublisherName: row.legalPublisherName,
    legalPublisherAddress: row.legalPublisherAddress,
    legalPublisherSiret: row.legalPublisherSiret,
    legalPublicationDirector: row.legalPublicationDirector,
    legalContactEmail: row.legalContactEmail,
    legalHostName: row.legalHostName,
    legalHostAddress: row.legalHostAddress,
    legalHostPhone: row.legalHostPhone,
    legalMediatorName: row.legalMediatorName,
    legalMediatorWebsite: row.legalMediatorWebsite,
  };
}

export async function updateSiteSettings(
  payload: SiteSettingsInput,
  updatedBy: string | null,
) {
  const cleanLegal = (value: unknown) =>
    typeof value === "string" && value.trim() ? value.trim() : null;

  const data = {
    defaultUiLanguage: payload.defaultUiLanguage as string,
    defaultQuestionLanguage: payload.defaultQuestionLanguage as string,
    defaultDailyGoal: payload.defaultDailyGoal as number,
    defaultShowFrench: Boolean(payload.defaultShowFrench),
    defaultShowTranslation: Boolean(payload.defaultShowTranslation),
    registrationEnabled: Boolean(payload.registrationEnabled),
    ...(typeof payload.pageExamGuideEnabled === "boolean"
      ? { pageExamGuideEnabled: payload.pageExamGuideEnabled }
      : {}),
    ...(typeof payload.pageAnswersEnabled === "boolean"
      ? { pageAnswersEnabled: payload.pageAnswersEnabled }
      : {}),
    ...(typeof payload.pageResourcesEnabled === "boolean"
      ? { pageResourcesEnabled: payload.pageResourcesEnabled }
      : {}),
    ...(typeof payload.pageOrganismesEnabled === "boolean"
      ? { pageOrganismesEnabled: payload.pageOrganismesEnabled }
      : {}),
    ...(typeof payload.pageAboutEnabled === "boolean"
      ? { pageAboutEnabled: payload.pageAboutEnabled }
      : {}),
    ...(typeof payload.pageChangelogEnabled === "boolean"
      ? { pageChangelogEnabled: payload.pageChangelogEnabled }
      : {}),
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
    legalPublisherName: cleanLegal(payload.legalPublisherName),
    legalPublisherAddress: cleanLegal(payload.legalPublisherAddress),
    legalPublisherSiret: cleanLegal(payload.legalPublisherSiret),
    legalPublicationDirector: cleanLegal(payload.legalPublicationDirector),
    legalContactEmail: cleanLegal(payload.legalContactEmail),
    legalHostName: cleanLegal(payload.legalHostName),
    legalHostAddress: cleanLegal(payload.legalHostAddress),
    legalHostPhone: cleanLegal(payload.legalHostPhone),
    legalMediatorName: cleanLegal(payload.legalMediatorName),
    legalMediatorWebsite: cleanLegal(payload.legalMediatorWebsite),
    updatedBy,
  };

  return prisma.siteSetting.upsert({
    where: { id: "default" },
    create: { id: "default", ...data },
    update: data,
  });
}
