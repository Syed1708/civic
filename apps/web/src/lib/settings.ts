import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";

export interface ResolvedSettings {
  uiLanguage: Lang;
  questionLanguage: Lang;
  showFrench: boolean;
  showTranslation: boolean;
  dailyGoal: number;
  examDate: Date | null;
  examReminderEnabled: boolean;
  streakReminderEnabled: boolean;
  darkMode: boolean;
}

export async function getSettings(userId: string, fallbackLang: Lang): Promise<ResolvedSettings> {
  const settings = await prisma.userSettings.findUnique({ where: { userId } });

  if (!settings) {
    return {
      uiLanguage: fallbackLang,
      questionLanguage: fallbackLang === "fr" ? "bn" : fallbackLang,
      showFrench: true,
      showTranslation: true,
      dailyGoal: 20,
      examDate: null,
      examReminderEnabled: true,
      streakReminderEnabled: true,
      darkMode: false,
    };
  }

  return {
    uiLanguage: settings.uiLanguage as Lang,
    questionLanguage: settings.questionLanguage as Lang,
    showFrench: settings.showFrench,
    showTranslation: settings.showTranslation,
    dailyGoal: settings.dailyGoal,
    examDate: settings.examDate,
    examReminderEnabled: settings.examReminderEnabled,
    streakReminderEnabled: settings.streakReminderEnabled,
    darkMode: settings.darkMode,
  };
}

export async function ensureSettings(userId: string, lang: Lang) {
  return prisma.userSettings.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      uiLanguage: lang,
      questionLanguage: lang === "fr" ? "bn" : lang,
    },
  });
}
