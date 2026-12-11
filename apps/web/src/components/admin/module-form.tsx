"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { LANG_LABELS } from "@civic/core";
import type { Lang } from "@civic/core";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { MODULE_ICONS } from "@/lib/admin-content-shared";
import { cn } from "@/lib/utils";

type FormLang = Extract<Lang, "fr" | "bn" | "en" | "ar">;
const FORM_LANGS: FormLang[] = ["fr", "bn", "en", "ar"];

export interface ModuleFormValues {
  code: string;
  order: number;
  icon: string;
  color: string;
  label: Record<FormLang, string>;
  description: Record<FormLang, string>;
  examTypeIds: string[];
}

const EMPTY_LANG = { fr: "", bn: "", en: "", ar: "" } as const;

export function emptyModuleValues(order: number): ModuleFormValues {
  return {
    code: "",
    order,
    icon: "BookOpen",
    color: "#c2410c",
    label: { ...EMPTY_LANG },
    description: { ...EMPTY_LANG },
    examTypeIds: [],
  };
}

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
  const router = useRouter();
  const [values, setValues] = useState<ModuleFormValues>(initial);
  const [activeLang, setActiveLang] = useState<FormLang>("fr");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof ModuleFormValues>(key: K, value: ModuleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function updateText(key: "label" | "description", lang: FormLang, value: string) {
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
      setError("Le code doit être en minuscules, chiffres et tirets.");
      return;
    }
    if (!values.label.fr.trim()) {
      setError("Le libellé en français est requis.");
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
            label: values.label,
            description: values.description,
            examTypeIds: values.examTypeIds,
          }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "error");
      router.push("/admin/modules");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <h2 className="text-sm font-bold text-ink">Général</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="module-code">Code</Label>
            <Input
              id="module-code"
              value={values.code}
              onChange={(e) => update("code", e.target.value)}
              placeholder="droits-devoirs"
              disabled={mode === "edit"}
              className="font-mono"
            />
            <p className="mt-1.5 text-xs text-muted">
              {mode === "edit"
                ? "Le code ne peut pas être modifié après création."
                : "Minuscules, chiffres et tirets. Utilisé dans les URL."}
            </p>
          </div>

          <div>
            <Label htmlFor="module-order">Ordre</Label>
            <Input
              id="module-order"
              type="number"
              min={0}
              value={values.order}
              onChange={(e) => update("order", Number(e.target.value))}
            />
          </div>

          <div>
            <Label htmlFor="module-icon">Icône</Label>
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
            <Label htmlFor="module-color">Couleur</Label>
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
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">Libellés et descriptions</h2>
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
              Libellé · {LANG_LABELS[activeLang].native}
              {activeLang === "fr" ? " (obligatoire)" : ""}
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
              Description · {LANG_LABELS[activeLang].native}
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
          <h2 className="text-sm font-bold text-ink">Examens concernés</h2>
          <p className="mt-1 text-xs text-muted">
            Sélectionnez les types d&apos;examen pour lesquels ce module est proposé.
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
          {saving ? "Enregistrement…" : "Enregistrer"}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/modules")} disabled={saving}>
          Annuler
        </Button>
      </div>
    </div>
  );
}
