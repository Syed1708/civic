"use client";

import { useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  Check,
  Globe2,
  Loader2,
  RotateCcw,
  Save,
  ShieldCheck,
} from "lucide-react";
import type { Lang } from "@civic/core";
import { LANG_LABELS } from "@civic/core";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";

type QuestionHelpLanguage = "bn" | "en" | "ar" | "ps";

export interface SiteSettingsFormValues {
  defaultUiLanguage: Lang;
  defaultQuestionLanguage: QuestionHelpLanguage;
  defaultDailyGoal: number;
  defaultShowFrench: boolean;
  defaultShowTranslation: boolean;
  registrationEnabled: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  announcementEnabled: boolean;
  announcement: string;
}

const UI_LANGS: Lang[] = ["bn", "fr", "en", "ar", "ps"];
const QUESTION_LANGS: QuestionHelpLanguage[] = ["bn", "en", "ar", "ps"];

function SectionHeader({
  icon,
  title,
  description,
}: {
  icon: ReactNode;
  title: string;
  description: string;
}) {
  return (
    <div className="flex items-start gap-3 border-b border-line px-5 py-4">
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
        {icon}
      </span>
      <div className="min-w-0">
        <h2 className="text-sm font-bold text-ink">{title}</h2>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>
      </div>
    </div>
  );
}

export function SiteSettingsForm({ initial }: { initial: SiteSettingsFormValues }) {
  const { t } = useLang();
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);

  function update<K extends keyof SiteSettingsFormValues>(
    key: K,
    value: SiteSettingsFormValues[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
    setError(null);
  }

  function reset() {
    setValues(baseline);
    setSaved(false);
    setError(null);
  }

  async function save() {
    setError(null);

    if (
      !Number.isInteger(values.defaultDailyGoal) ||
      values.defaultDailyGoal < 5 ||
      values.defaultDailyGoal > 200
    ) {
      setError(t("admin.defaultGoalError"));
      return;
    }
    if (values.announcementEnabled && !values.announcement.trim()) {
      setError(t("admin.announcementRequired"));
      return;
    }

    setSaving(true);
    try {
      const response = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("admin.saveFailed"));
      setBaseline(values);
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("admin.saveFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)] lg:items-start">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <SectionHeader
              icon={<Globe2 className="size-4" />}
              title={t("admin.learnerDefaults")}
              description={t("admin.learnerDefaultsHint")}
            />
            <div className="space-y-5 px-5 py-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="site-ui-language">{t("admin.defaultUiLanguage")}</Label>
                  <Select
                    id="site-ui-language"
                    value={values.defaultUiLanguage}
                    onChange={(event) =>
                      update("defaultUiLanguage", event.target.value as Lang)
                    }
                  >
                    {UI_LANGS.map((code) => (
                      <option key={code} value={code}>
                        {LANG_LABELS[code].native} · {LANG_LABELS[code].latin}
                      </option>
                    ))}
                  </Select>
                </div>
                <div>
                  <Label htmlFor="site-question-language">{t("admin.defaultQuestionLanguage")}</Label>
                  <Select
                    id="site-question-language"
                    value={values.defaultQuestionLanguage}
                    onChange={(event) =>
                      update(
                        "defaultQuestionLanguage",
                        event.target.value as QuestionHelpLanguage,
                      )
                    }
                  >
                    {QUESTION_LANGS.map((code) => (
                      <option key={code} value={code}>
                        {LANG_LABELS[code].native} · {LANG_LABELS[code].latin}
                      </option>
                    ))}
                  </Select>
                </div>
              </div>

              <div>
                <Label htmlFor="site-daily-goal">{t("admin.defaultDailyGoal")}</Label>
                <Input
                  id="site-daily-goal"
                  type="number"
                  min={5}
                  max={200}
                  value={Number.isFinite(values.defaultDailyGoal) ? values.defaultDailyGoal : ""}
                  onChange={(event) =>
                    update(
                      "defaultDailyGoal",
                      event.target.value === "" ? Number.NaN : Number(event.target.value),
                    )
                  }
                  className="sm:max-w-40"
                />
                <p className="mt-1 text-xs text-muted">{t("admin.defaultDailyGoalHint")}</p>
              </div>

              <div className="divide-y divide-line rounded-xl border border-line px-4">
                <Switch
                  checked={values.defaultShowFrench}
                  onCheckedChange={(value) => update("defaultShowFrench", value)}
                  label={t("settings.showFrench")}
                  description={t("admin.defaultShowFrenchHint")}
                />
                <Switch
                  checked={values.defaultShowTranslation}
                  onCheckedChange={(value) => update("defaultShowTranslation", value)}
                  label={t("admin.defaultShowTranslation")}
                  description={t("admin.defaultShowTranslationHint")}
                />
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <SectionHeader
              icon={<Bell className="size-4" />}
              title={t("admin.announcement")}
              description={t("admin.announcementHint")}
            />
            <div className="space-y-4 px-5 py-5">
              <div className="rounded-xl border border-line px-4">
                <Switch
                  checked={values.announcementEnabled}
                  onCheckedChange={(value) => update("announcementEnabled", value)}
                  label={t("admin.showAnnouncement")}
                  description={t("admin.showAnnouncementHint")}
                />
              </div>
              {values.announcementEnabled ? (
                <div>
                  <Label htmlFor="site-announcement">{t("admin.announcementText")}</Label>
                  <Textarea
                    id="site-announcement"
                    rows={4}
                    maxLength={1000}
                    value={values.announcement}
                    onChange={(event) => update("announcement", event.target.value)}
                    placeholder={t("admin.announcementPlaceholder")}
                  />
                  <p className="mt-1 text-right text-[11px] font-semibold text-muted">
                    {values.announcement.length}/1000
                  </p>
                </div>
              ) : null}
            </div>
          </section>
        </div>

        <section className="card overflow-hidden">
          <SectionHeader
            icon={<ShieldCheck className="size-4" />}
            title={t("admin.registrationMaintenance")}
            description={t("admin.registrationMaintenanceHint")}
          />
          <div className="space-y-4 px-5 py-5">
            <div className="rounded-xl border border-line px-4">
              <Switch
                checked={values.registrationEnabled}
                onCheckedChange={(value) => update("registrationEnabled", value)}
                label={t("admin.allowRegistration")}
                description={t("admin.allowRegistrationHint")}
              />
            </div>
            <div className="rounded-xl border border-line px-4">
              <Switch
                checked={values.maintenanceMode}
                onCheckedChange={(value) => update("maintenanceMode", value)}
                label={t("admin.maintenanceMode")}
                description={t("admin.maintenanceModeHint")}
              />
            </div>
            {values.maintenanceMode ? (
              <div>
                <Label htmlFor="site-maintenance-message">{t("admin.maintenanceMessage")}</Label>
                <Textarea
                  id="site-maintenance-message"
                  rows={4}
                  maxLength={1000}
                  value={values.maintenanceMessage}
                  onChange={(event) => update("maintenanceMessage", event.target.value)}
                  placeholder={t("admin.maintenanceMessagePlaceholder")}
                />
                <p className="mt-1 text-right text-[11px] font-semibold text-muted">
                  {values.maintenanceMessage.length}/1000
                </p>
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <div className="sticky bottom-4 z-20">
        <div className="card flex flex-wrap items-center justify-between gap-3 px-4 py-3 shadow-lg shadow-stone-900/5">
          <div className="min-w-0 text-xs font-semibold" role="status" aria-live="polite">
            {error ? (
              <span className="text-bad-700">{error}</span>
            ) : dirty ? (
              <span className="text-amber-700">{t("settings.unsavedChanges")}</span>
            ) : saved ? (
              <span className="inline-flex items-center gap-1 text-ok-700">
                <Check className="size-3.5" />
                {t("common.saved")}
              </span>
            ) : (
              <span className="text-muted">{t("admin.settingsImmediateHint")}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {dirty ? (
              <Button type="button" variant="outline" size="sm" onClick={reset} disabled={saving}>
                <RotateCcw className="size-3.5" />
                {t("common.reset")}
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              onClick={save}
              disabled={saving || !dirty}
              className={cn("min-w-28")}
            >
              {saving ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Save className="size-4" />
              )}
              {saving ? t("common.saving") : t("common.save")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
