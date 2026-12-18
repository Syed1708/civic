"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { LANG_LABELS } from "@civic/core";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/components/language-provider";
import {
  MODULE_ICONS,
  type ModuleFormLang,
  type ModuleFormValues,
} from "@/lib/admin-content-shared";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";

const FORM_LANGS: ModuleFormLang[] = ["fr", "bn", "en", "ar"];

export function ModuleForm({
  mode,
  moduleId,
  initial,
  examTypes,
}: {
  mode: "create" | "edit";
  moduleId?: string;
  initial: ModuleFormValues;
  examTypes: { id: string; code: string; label: string }[];
}) {
  const { t } = useLang();
  const router = useRouter();
  const [values, setValues] = useState<ModuleFormValues>(initial);
  const [activeLang, setActiveLang] = useState<ModuleFormLang>("fr");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof ModuleFormValues>(key: K, value: ModuleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function updateText(key: "label" | "description", lang: ModuleFormLang, value: string) {
    setValues((prev) => ({ ...prev, [key]: { ...prev[key], [lang]: value } }));
  }

  function toggleExamType(id: string) {
    setValues((prev) => ({
      ...prev,
      examTypeIds: prev.examTypeIds.includes(id)
        ? prev.examTypeIds.filter((value) => value !== id)
        : [...prev.examTypeIds, id],
    }));
  }

  async function save() {
    setError(null);

    if (mode === "create" && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.code.trim())) {
      setError(t("admin.codeFormatError"));
      return;
    }
    if (!values.label.fr.trim()) {
      setError(t("admin.frenchLabelRequired"));
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        mode === "edit" ? `/api/admin/modules/${moduleId}` : "/api/admin/modules",
        {
          method: mode === "edit" ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(mode === "create" ? { code: values.code.trim() } : {}),
            order: Number(values.order),
            icon: values.icon,
            color: values.color,
            isPremium: values.isPremium,
            label: values.label,
            description: values.description,
            examTypeIds: values.examTypeIds,
          }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("common.error"));
      router.push("/admin/modules");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <h2 className="text-sm font-bold text-ink">{t("admin.general")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="module-code">{t("admin.code")}</Label>
            <Input
              id="module-code"
              value={values.code}
              onChange={(e) => update("code", e.target.value)}
              placeholder="droits-devoirs"
              disabled={mode === "edit"}
              className="font-mono"
            />
            <p className="mt-1.5 text-xs text-muted">
              {mode === "edit" ? t("admin.codeLockedHint") : t("admin.codeFormatHint")}
            </p>
          </div>

          <div>
            <Label htmlFor="module-order">{t("admin.order")}</Label>
            <Input
              id="module-order"
              type="number"
              min={0}
              value={values.order}
              onChange={(e) => update("order", Number(e.target.value))}
            />
          </div>

          <div>
            <Label htmlFor="module-icon">{t("admin.icon")}</Label>
            <Select
              id="module-icon"
              value={values.icon}
              onChange={(e) => update("icon", e.target.value)}
            >
              {MODULE_ICONS.map((icon) => (
                <option key={icon} value={icon}>
                  {icon}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="module-color">{t("admin.color")}</Label>
            <div className="flex items-center gap-2">
              <input
                id="module-color"
                type="color"
                value={values.color}
                onChange={(e) => update("color", e.target.value)}
                className="size-11 shrink-0 rounded-xl border border-line bg-white p-1"
              />
              <Input
                value={values.color}
                onChange={(e) => update("color", e.target.value)}
                className="font-mono"
              />
            </div>
          </div>
        </div>
        <div className="mt-4 rounded-xl border border-line px-4">
          <Switch
            checked={values.isPremium}
            onCheckedChange={(value) => update("isPremium", value)}
            label={t("admin.modulePremium")}
            description={t("admin.modulePremiumHint")}
          />
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">{t("admin.labelsAndDescriptions")}</h2>
          <div className="flex flex-wrap gap-1">
            {FORM_LANGS.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setActiveLang(lang)}
                className={cn(
                  "rounded-lg px-2.5 py-1 text-xs font-bold transition-colors",
                  activeLang === lang
                    ? "bg-brand-700 text-white"
                    : "border border-line bg-white text-ink-soft hover:border-brand-300",
                )}
              >
                {LANG_LABELS[lang].native}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="module-label">
              {t("admin.labelWithLang", { lang: LANG_LABELS[activeLang].native })}
              {activeLang === "fr" ? ` ${t("admin.requiredHint")}` : ""}
            </Label>
            <Input
              id="module-label"
              value={values.label[activeLang]}
              onChange={(e) => updateText("label", activeLang, e.target.value)}
              dir={activeLang === "ar" ? "rtl" : "ltr"}
            />
          </div>
          <div>
            <Label htmlFor="module-description">
              {t("admin.descriptionWithLang", { lang: LANG_LABELS[activeLang].native })}
            </Label>
            <Textarea
              id="module-description"
              rows={3}
              value={values.description[activeLang]}
              onChange={(e) => updateText("description", activeLang, e.target.value)}
              dir={activeLang === "ar" ? "rtl" : "ltr"}
            />
          </div>
        </div>
      </section>

      {examTypes.length > 0 ? (
        <section className="card p-5">
          <h2 className="text-sm font-bold text-ink">{t("admin.relatedExamTypes")}</h2>
          <p className="mt-1 text-xs text-muted">
            {t("admin.relatedExamTypesHint")}
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            {examTypes.map((examType) => {
              const checked = values.examTypeIds.includes(examType.id);
              return (
                <button
                  key={examType.id}
                  type="button"
                  onClick={() => toggleExamType(examType.id)}
                  className={cn(
                    "rounded-xl border px-3 py-2 text-sm font-semibold transition-colors",
                    checked
                      ? "border-brand-500 bg-brand-50 text-brand-800"
                      : "border-line bg-white text-ink-soft hover:border-brand-300",
                  )}
                >
                  {examType.label} · {examType.code}
                </button>
              );
            })}
          </div>
        </section>
      ) : null}

      <FieldError>{error}</FieldError>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? t("common.saving") : t("common.save")}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/modules")} disabled={saving}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}
