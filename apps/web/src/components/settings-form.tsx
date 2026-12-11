"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2 } from "lucide-react";
import type { Lang } from "@civic/core";
import { LANG_LABELS } from "@civic/core";
import { useLang } from "@/components/language-provider";
import { Switch } from "@/components/ui/switch";
import { Select } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type PairLang = "bn" | "en" | "ar" | "ps";

export interface SettingsValues {
  uiLanguage: Lang;
  questionLanguage: Lang;
  showFrench: boolean;
  showTranslation: boolean;
  dailyGoal: number;
  examDate: string | null;
  examReminderEnabled: boolean;
  streakReminderEnabled: boolean;
}

const PAIR_LANGS: PairLang[] = ["bn", "en", "ar", "ps"];

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const { t, setLang } = useLang();
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
    setSaved(false);
  }

  async function save() {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      if (!response.ok) throw new Error("save failed");
      setLang(values.uiLanguage);
      setSaved(true);
      router.refresh();
    } catch {
      setError(t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  const questionLang = (
    values.questionLanguage === "fr" ? "bn" : values.questionLanguage
  ) as PairLang;

  return (
    <div className="space-y-5">
      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">
          {t("settings.languages")}
        </h2>

        <div className="space-y-5 px-5 py-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink-soft">
              {t("settings.uiLanguage")}
            </label>
            <Select
              value={values.uiLanguage}
              onChange={(e) => update("uiLanguage", e.target.value as Lang)}
            >
              {(["bn", "fr", "en", "ar", "ps"] as Lang[]).map((code) => (
                <option key={code} value={code}>
                  {LANG_LABELS[code].native} · {LANG_LABELS[code].latin}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-ink-soft">
              {t("settings.questionLanguage")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PAIR_LANGS.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => update("questionLanguage", code)}
                  className={cn(
                    "relative rounded-xl border px-3 py-2.5 text-center transition-all",
                    questionLang === code
                      ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100"
                      : "border-line bg-white hover:border-brand-300",
                  )}
                >
                  <span className="block text-sm font-bold text-ink">
                    {LANG_LABELS[code].native}
                  </span>
                  <span className="mt-0.5 block text-[10px] font-semibold text-muted">
                    {LANG_LABELS[code].latin}
                  </span>
                  {questionLang === code ? (
                    <Check className="absolute top-1.5 right-1.5 size-3 text-brand-700" />
                  ) : null}
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-muted">
              {LANG_LABELS.fr.native} + {LANG_LABELS[questionLang].native}
            </p>
          </div>

          <div className="divide-y divide-line rounded-xl border border-line px-4">
            <Switch
              checked={values.showFrench}
              onCheckedChange={(v) => update("showFrench", v)}
              label={t("settings.showFrench")}
              description="Français — langue de l'examen"
            />
            <Switch
              checked={values.showTranslation}
              onCheckedChange={(v) => update("showTranslation", v)}
              label={t("settings.showTranslation")}
              description={LANG_LABELS[questionLang].native}
            />
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">
          {t("settings.study")}
        </h2>
        <div className="space-y-4 px-5 py-4">
          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink-soft">
              {t("settings.dailyGoal")}
            </label>
            <Select
              value={String(values.dailyGoal)}
              onChange={(e) => update("dailyGoal", Number(e.target.value))}
            >
              {[10, 20, 30, 40, 60].map((goal) => (
                <option key={goal} value={goal}>
                  {goal} {t("common.questions")}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-semibold text-ink-soft">
              {t("settings.examDate")}
            </label>
            <input
              type="date"
              value={values.examDate ?? ""}
              onChange={(e) => update("examDate", e.target.value || null)}
              className="h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">
          {t("settings.notifications")}
        </h2>
        <div className="divide-y divide-line px-4">
          <Switch
            checked={values.examReminderEnabled}
            onCheckedChange={(v) => update("examReminderEnabled", v)}
            label={t("settings.examReminder")}
          />
          <Switch
            checked={values.streakReminderEnabled}
            onCheckedChange={(v) => update("streakReminderEnabled", v)}
            label={t("settings.streakReminder")}
          />
        </div>
      </section>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          {saving ? t("common.saving") : t("common.save")}
        </Button>
        {saved ? (
          <span className="inline-flex items-center gap-1 text-sm font-semibold text-ok-700">
            <Check className="size-4" />
            {t("common.saved")}
          </span>
        ) : null}
        {error ? <span className="text-sm font-semibold text-bad-700">{error}</span> : null}
      </div>
    </div>
  );
}
