import { SlidersHorizontal, MonitorSmartphone } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { describeDevice } from "@/lib/device-shared";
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
  const currentSession = await prisma.session.findUnique({
    where: { id: session.session.id },
    select: { userAgent: true, ipAddress: true, createdAt: true },
  });
  const rawAgent = currentSession?.userAgent?.trim() ?? "";
  const deviceLabel = describeDevice(rawAgent) ?? t("settings.unknownDevice");
  const localeTag =
    lang === "bn" ? "bn-BD" : lang === "ar" ? "ar" : lang === "ps" ? "ps-AF" : lang === "en" ? "en-GB" : "fr-FR";
  const sinceLabel = currentSession
    ? new Intl.DateTimeFormat(localeTag, {
        day: "numeric",
        month: "long",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }).format(currentSession.createdAt)
    : "—";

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
          examReminderDays: settings.examReminderDays,
          streakReminderEnabled: settings.streakReminderEnabled,
        }}
      />

      <section className="card p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
            <MonitorSmartphone className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-sm font-bold text-ink">{t("settings.deviceTitle")}</h2>
            <p className="mt-0.5 text-xs leading-relaxed text-muted">
              {t("settings.deviceHint")}
            </p>
            <dl className="mt-3 grid gap-2 text-xs sm:grid-cols-3">
              <div>
                <dt className="font-bold text-muted">{t("settings.deviceBrowser")}</dt>
                <dd className="mt-0.5 break-all text-ink" title={rawAgent || undefined}>
                  {deviceLabel}
                </dd>
              </div>
              <div>
                <dt className="font-bold text-muted">{t("settings.deviceIp")}</dt>
                <dd className="mt-0.5 text-ink">{currentSession?.ipAddress ?? "—"}</dd>
              </div>
              <div>
                <dt className="font-bold text-muted">{t("settings.deviceSince")}</dt>
                <dd className="mt-0.5 text-ink">{sinceLabel}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
}
