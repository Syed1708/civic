"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import {
  Bell,
  CalendarDays,
  Check,
  Languages,
  Loader2,
  RotateCcw,
  Save,
  Target,
  X,
} from "lucide-react";
import type { Lang } from "@civic/core";
import { LANG_LABELS, isRtl } from "@civic/core";
import { useLang } from "@/components/language-provider";
import { Switch } from "@/components/ui/switch";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  examReminderDays: number;
  streakReminderEnabled: boolean;
}

const PAIR_LANGS: PairLang[] = ["bn", "en", "ar", "ps"];
const UI_LANGS: Lang[] = ["bn", "fr", "en", "ar", "ps"];
const DAILY_GOALS = [10, 20, 30, 40, 60];
const SAMPLE_FRENCH = "Quelle est la devise de la République française ?";
const SAMPLE_TRANSLATIONS: Record<PairLang, string> = {
  bn: "ফরাসি প্রজাতন্ত্রের নীতিবাক্য কী?",
  en: "What is the motto of the French Republic?",
  ar: "ما هو شعار الجمهورية الفرنسية؟",
  ps: "د فرانسې د جمهوریت شعار څه دی؟",
};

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

export function SettingsForm({ initial }: { initial: SettingsValues }) {
  const { t, setLang } = useLang();
  const router = useRouter();
  const [values, setValues] = useState(initial);
  const [baseline, setBaseline] = useState(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const dirty = JSON.stringify(values) !== JSON.stringify(baseline);

  function update<K extends keyof SettingsValues>(key: K, value: SettingsValues[K]) {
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
      setBaseline(values);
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

  const daysUntilExam = useMemo(() => {
    if (!values.examDate) return null;
    const target = new Date(`${values.examDate}T00:00:00`);
    if (Number.isNaN(target.getTime())) return null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return Math.ceil((target.getTime() - today.getTime()) / 86_400_000);
  }, [values.examDate]);

  const showFrenchLine = values.showFrench || !values.showTranslation;

  return (
    <div className="space-y-5">
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:items-start">
      <section className="card overflow-hidden">
        <SectionHeader
          icon={<Languages className="size-4" />}
          title={t("settings.languages")}
          description={t("settings.languagesHint")}
        />

        <div className="space-y-6 px-5 py-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-ink-soft">{t("settings.uiLanguage")}</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {UI_LANGS.map((code) => {
                const selected = values.uiLanguage === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update("uiLanguage", code)}
                    className={cn(
                      "relative rounded-xl border px-3 py-2.5 text-center transition-all",
                      selected
                        ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100"
                        : "border-line bg-white hover:border-brand-300 hover:bg-brand-50/30",
                    )}
                  >
                    <span className="block text-sm font-bold text-ink">
                      {LANG_LABELS[code].native}
                    </span>
                    <span className="mt-0.5 block text-[10px] font-semibold text-muted">
                      {LANG_LABELS[code].latin}
                    </span>
                    {selected ? (
                      <Check className="absolute top-1.5 right-1.5 size-3 text-brand-700" />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted">{t("settings.uiLanguageHint")}</p>
          </div>

          <div>
            <p className="mb-2 text-sm font-semibold text-ink-soft">
              {t("settings.questionLanguage")}
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {PAIR_LANGS.map((code) => {
                const selected = questionLang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update("questionLanguage", code)}
                    className={cn(
                      "relative rounded-xl border px-3 py-2.5 text-center transition-all",
                      selected
                        ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100"
                        : "border-line bg-white hover:border-brand-300 hover:bg-brand-50/30",
                    )}
                  >
                    <span className="block text-sm font-bold text-ink">
                      {LANG_LABELS[code].native}
                    </span>
                    <span className="mt-0.5 block text-[10px] font-semibold text-muted">
                      {LANG_LABELS[code].latin}
                    </span>
                    {selected ? (
                      <Check className="absolute top-1.5 right-1.5 size-3 text-brand-700" />
                    ) : null}
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted">{t("settings.questionLanguageHint")}</p>

            <div className="mt-4 overflow-hidden rounded-xl border border-line bg-stone-50/50">
              <div className="flex items-center justify-between gap-2 border-b border-line px-3.5 py-2">
                <span className="text-[10px] font-bold uppercase tracking-wide text-muted">
                  {t("settings.preview")}
                </span>
                <span className="text-[10px] font-semibold text-muted">
                  {LANG_LABELS.fr.native} + {LANG_LABELS[questionLang].native}
                </span>
              </div>
              <div className="space-y-1.5 bg-white px-3.5 py-3">
                {showFrenchLine ? (
                  <p className="text-sm font-semibold leading-snug text-ink">{SAMPLE_FRENCH}</p>
                ) : null}
                {values.showTranslation ? (
                  <p
                    lang={questionLang}
                    dir={isRtl(questionLang) ? "rtl" : "ltr"}
                    className="text-[13px] leading-relaxed text-ink-soft"
                  >
                    {SAMPLE_TRANSLATIONS[questionLang]}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="mt-4 divide-y divide-line rounded-xl border border-line px-4">
              <Switch
                checked={values.showFrench}
                onCheckedChange={(v) => update("showFrench", v)}
                label={t("settings.showFrench")}
                description={t("settings.showFrenchHint")}
              />
              <Switch
                checked={values.showTranslation}
                onCheckedChange={(v) => update("showTranslation", v)}
                label={t("settings.showTranslation")}
                description={LANG_LABELS[questionLang].native}
              />
            </div>
          </div>
        </div>
      </section>

      <div className="space-y-5">
      <section className="card overflow-hidden">
        <SectionHeader
          icon={<Target className="size-4" />}
          title={t("settings.study")}
          description={t("settings.studyHint")}
        />

        <div className="space-y-6 px-5 py-5">
          <div>
            <p className="mb-2 text-sm font-semibold text-ink-soft">{t("settings.dailyGoal")}</p>
            <div className="grid grid-cols-5 gap-2">
              {DAILY_GOALS.map((goal) => {
                const selected = values.dailyGoal === goal;
                return (
                  <button
                    key={goal}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => update("dailyGoal", goal)}
                    className={cn(
                      "rounded-xl border px-2 py-2.5 text-center transition-all",
                      selected
                        ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100"
                        : "border-line bg-white hover:border-brand-300 hover:bg-brand-50/30",
                    )}
                  >
                    <span className="block text-sm font-extrabold text-ink">{goal}</span>
                    <span className="mt-0.5 block text-[10px] font-semibold text-muted">
                      {t("common.questions")}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-2 text-xs text-muted">{t("settings.dailyGoalHint")}</p>
          </div>

          <div>
            <label
              htmlFor="exam-date"
              className="mb-2 block text-sm font-semibold text-ink-soft"
            >
              {t("settings.examDate")}
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <CalendarDays className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted" />
                <Input
                  id="exam-date"
                  type="date"
                  value={values.examDate ?? ""}
                  onChange={(e) => update("examDate", e.target.value || null)}
                  className="pl-10"
                />
              </div>
              {values.examDate ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => update("examDate", null)}
                  className="h-11"
                >
                  <X className="size-3.5" />
                  {t("settings.examDateClear")}
                </Button>
              ) : null}
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <p className="text-xs text-muted">{t("settings.examDateHint")}</p>
              {daysUntilExam != null && daysUntilExam > 0 ? (
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-800">
                  {t("settings.daysUntilExam", { count: daysUntilExam })}
                </span>
              ) : null}
            </div>
          </div>
        </div>
      </section>

      <section className="card overflow-hidden">
        <SectionHeader
          icon={<Bell className="size-4" />}
          title={t("settings.notifications")}
          description={t("settings.notificationsHint")}
        />
        <div className="divide-y divide-line px-4">
          <Switch
            checked={values.examReminderEnabled}
            onCheckedChange={(v) => update("examReminderEnabled", v)}
            label={t("settings.examReminder")}
            description={t("settings.examReminderHint")}
          />
          {values.examReminderEnabled ? (
            <div className="px-1 py-4">
              <p className="text-sm font-semibold text-ink-soft">
                {t("settings.examReminderDays")}
              </p>
              <p className="mt-0.5 text-xs text-muted">{t("settings.examReminderDaysHint")}</p>
              <div className="mt-3 grid grid-cols-5 gap-2">
                {[1, 2, 3, 5, 7].map((days) => {
                  const selected = values.examReminderDays === days;
                  return (
                    <button
                      key={days}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => update("examReminderDays", days)}
                      className={cn(
                        "rounded-xl border px-1.5 py-2 text-center transition-all",
                        selected
                          ? "border-brand-500 bg-brand-50 ring-2 ring-brand-100"
                          : "border-line bg-white hover:border-brand-300 hover:bg-brand-50/30",
                      )}
                    >
                      <span className="block text-sm font-extrabold text-ink">
                        {t("settings.daysBeforeOption", { days })}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : null}
          <Switch
            checked={values.streakReminderEnabled}
            onCheckedChange={(v) => update("streakReminderEnabled", v)}
            label={t("settings.streakReminder")}
            description={t("settings.streakReminderHint")}
          />
        </div>
      </section>
      </div>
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
              <span className="text-muted">{t("settings.subtitle")}</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {dirty ? (
              <Button type="button" variant="outline" size="sm" onClick={reset} disabled={saving}>
                <RotateCcw className="size-3.5" />
                {t("settings.reset")}
              </Button>
            ) : null}
            <Button
              type="button"
              size="sm"
              onClick={save}
              disabled={saving || !dirty}
              className="min-w-28"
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
