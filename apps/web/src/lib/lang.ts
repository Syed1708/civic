import { cookies } from "next/headers";
import type { Lang } from "@civic/core";
import { prisma } from "@civic/db";
import { LANG_COOKIE, resolveLang } from "@/lib/i18n";
import { getSession } from "@/lib/session";
import { getSiteSettings } from "@/lib/site-settings";
import { resolveThemeCookie, THEME_COOKIE } from "@/lib/theme";

/**
 * Interface language for the current request.
 * A signed-in learner's saved preference wins over the browser cookie so the
 * choice follows them across devices.
 */
export async function getLang(): Promise<Lang> {
  const session = await getSession();

  if (session?.user) {
    const settings = await prisma.userSettings.findUnique({
      where: { userId: session.user.id },
      select: { uiLanguage: true },
    });
    if (settings?.uiLanguage) return resolveLang(settings.uiLanguage);
  }

  const cookieStore = await cookies();
  const cookieLang = cookieStore.get(LANG_COOKIE)?.value;
  if (cookieLang) return resolveLang(cookieLang);

  const site = await getSiteSettings();
  return resolveLang(site.defaultUiLanguage);
}

export interface ContentSettings {
  uiLanguage: Lang;
  questionLanguage: Lang;
  showFrench: boolean;
  showTranslation: boolean;
  darkMode: boolean;
}

/** Language pair used to render questions. Falls back to cookie defaults. */
export async function getContentSettings(): Promise<ContentSettings> {
  const lang = await getLang();
  const session = await getSession();
  const themeCookie = resolveThemeCookie((await cookies()).get(THEME_COOKIE)?.value);

  if (session?.user) {
    const settings = await prisma.userSettings.findUnique({
      where: { userId: session.user.id },
    });
    if (settings) {
      return {
        uiLanguage: resolveLang(settings.uiLanguage),
        questionLanguage: resolveLang(settings.questionLanguage),
        showFrench: settings.showFrench,
        showTranslation: settings.showTranslation,
        darkMode: themeCookie ?? settings.darkMode,
      };
    }
  }

  const site = await getSiteSettings();
  return {
    uiLanguage: lang,
    questionLanguage: site.defaultQuestionLanguage,
    showFrench: site.defaultShowFrench,
    showTranslation: site.defaultShowTranslation,
    darkMode: themeCookie ?? false,
  };
}
