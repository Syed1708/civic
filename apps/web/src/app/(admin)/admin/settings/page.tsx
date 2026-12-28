import { redirect } from "next/navigation";
import { Settings } from "lucide-react";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getSiteSettings } from "@/lib/site-settings";
import { SiteSettingsForm } from "@/components/admin/site-settings-form";
import { PageHeader } from "@/components/page-header";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.settings") };
}

export default async function AdminSettingsPage() {
  const session = await requireAdmin();
  const role = (session.user as { role?: string }).role;
  if (role !== "ADMIN") redirect("/admin");

  const lang = await getLang();
  const t = getT(lang);
  const settings = await getSiteSettings();

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Settings className="size-5" />}
        title={t("settings.title")}
        subtitle={t("admin.settingsSubtitle")}
      />

      <SiteSettingsForm
        initial={{
          defaultUiLanguage: settings.defaultUiLanguage,
          defaultQuestionLanguage: settings.defaultQuestionLanguage,
          defaultDailyGoal: settings.defaultDailyGoal,
          defaultShowFrench: settings.defaultShowFrench,
          defaultShowTranslation: settings.defaultShowTranslation,
          registrationEnabled: settings.registrationEnabled,
          pageExamGuideEnabled: settings.pageExamGuideEnabled,
          pageAnswersEnabled: settings.pageAnswersEnabled,
          pageResourcesEnabled: settings.pageResourcesEnabled,
          pageOrganismesEnabled: settings.pageOrganismesEnabled,
          pageAboutEnabled: settings.pageAboutEnabled,
          pageChangelogEnabled: settings.pageChangelogEnabled,
          maintenanceMode: settings.maintenanceMode,
          maintenanceMessage: settings.maintenanceMessage ?? "",
          announcementEnabled: settings.announcementEnabled,
          announcement: settings.announcement ?? "",
          legalPublisherName: settings.legalPublisherName ?? "",
          legalPublisherAddress: settings.legalPublisherAddress ?? "",
          legalPublisherSiret: settings.legalPublisherSiret ?? "",
          legalPublicationDirector: settings.legalPublicationDirector ?? "",
          legalContactEmail: settings.legalContactEmail ?? "",
          legalHostName: settings.legalHostName ?? "",
          legalHostAddress: settings.legalHostAddress ?? "",
          legalHostPhone: settings.legalHostPhone ?? "",
          legalMediatorName: settings.legalMediatorName ?? "",
          legalMediatorWebsite: settings.legalMediatorWebsite ?? "",
        }}
      />
    </div>
  );
}
