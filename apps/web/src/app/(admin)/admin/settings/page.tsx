import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getSiteSettings } from "@/lib/site-settings";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { PageHeader } from "@/components/page-header";

export const metadata = { title: "Paramètres" };

export default async function AdminSettingsPage() {
  const session = await requireAdmin();
  const role = (session.user as { role?: string }).role;
  if (role !== "ADMIN") redirect("/admin");

  const settings = await getSiteSettings();

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Settings className="size-5" />}
        title="Paramètres"
        subtitle="Réglages de la plateforme : valeurs par défaut des apprenants, inscriptions, maintenance et annonce."
      />

      <SiteSettingsForm
        initial={{
          defaultUiLanguage: settings.defaultUiLanguage,
          defaultQuestionLanguage: settings.defaultQuestionLanguage,
          defaultDailyGoal: settings.defaultDailyGoal,
          defaultShowFrench: settings.defaultShowFrench,
          defaultShowTranslation: settings.defaultShowTranslation,
          registrationEnabled: settings.registrationEnabled,
          maintenanceMode: settings.maintenanceMode,
          maintenanceMessage: settings.maintenanceMessage ?? "",
          announcementEnabled: settings.announcementEnabled,
          announcement: settings.announcement ?? "",
        }}
      />
    </div>
  );
}
