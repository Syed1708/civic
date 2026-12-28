import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import { getSiteSettings } from "@/lib/site-settings";

export interface ResolvedSettings {
  uiLanguage: Lang;
  questionLanguage: Lang;
  showFrench: boolean;
  showTranslation: boolean;
  dailyGoal: number;
  examDate: Date | null;
  examReminderEnabled: boolean;
  examReminderDays: number;
  streakReminderEnabled: boolean;
  darkMode: boolean;
}

export async function getSettings(userId: string, fallbackLang: Lang): Promise<ResolvedSettings> {
  const settings = await prisma.userSettings.findUnique({ where: { userId } });

  if (!settings) {
    const site = await getSiteSettings();
    return {
      uiLanguage: fallbackLang,
      questionLanguage: site.defaultQuestionLanguage,
      showFrench: site.defaultShowFrench,
      showTranslation: site.defaultShowTranslation,
      dailyGoal: site.defaultDailyGoal,
      examDate: null,
      examReminderEnabled: true,
      examReminderDays: 3,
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
    examReminderDays: settings.examReminderDays,
    streakReminderEnabled: settings.streakReminderEnabled,
    darkMode: settings.darkMode,
  };
}

export async function ensureSettings(userId: string, lang: Lang) {
  const site = await getSiteSettings();
  return prisma.userSettings.upsert({
    where: { userId },
    update: {},
    create: {
      userId,
      uiLanguage: lang,
      questionLanguage: site.defaultQuestionLanguage,
      dailyGoal: site.defaultDailyGoal,
      showFrench: site.defaultShowFrench,
      showTranslation: site.defaultShowTranslation,
    },
  });
}
