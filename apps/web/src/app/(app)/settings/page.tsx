import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/settings-form";

export const metadata = { title: "Paramètres" };

export default async function SettingsPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);
  const settings = await getSettings(session.user.id, lang);

  return (
    <div className="animate-in mx-auto max-w-2xl space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("settings.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("settings.subtitle")}</p>
      </header>

      <SettingsForm
        initial={{
          uiLanguage: settings.uiLanguage,
          questionLanguage: settings.questionLanguage,
          showFrench: settings.showFrench,
          showTranslation: settings.showTranslation,
          dailyGoal: settings.dailyGoal,
          examDate: settings.examDate ? settings.examDate.toISOString().slice(0, 10) : null,
          examReminderEnabled: settings.examReminderEnabled,
          streakReminderEnabled: settings.streakReminderEnabled,
        }}
      />
    </div>
  );
}
