import { SlidersHorizontal } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getSettings } from "@/lib/settings";
import { SettingsForm } from "@/components/settings-form";
import { PageHeader } from "@/components/page-header";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.settings") };
}

export default async function SettingsPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);
  const settings = await getSettings(session.user.id, lang);

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<SlidersHorizontal className="size-5" />}
        title={t("settings.title")}
        subtitle={t("settings.subtitle")}
      />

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
