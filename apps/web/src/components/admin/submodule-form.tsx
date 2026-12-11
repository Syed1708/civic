"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { LANG_LABELS } from "@civic/core";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { ModuleFormLang, SubmoduleFormValues } from "@/lib/admin-content-shared";
import { cn } from "@/lib/utils";

const FORM_LANGS: ModuleFormLang[] = ["fr", "bn", "en", "ar"];

export function SubmoduleForm({
  mode,
  submoduleId,
  initial,
  modules,
}: {
  mode: "create" | "edit";
  submoduleId?: string;
  initial: SubmoduleFormValues;
  modules: { id: string; code: string; label: string }[];
}) {
  const router = useRouter();
  const [values, setValues] = useState<SubmoduleFormValues>(initial);
  const [activeLang, setActiveLang] = useState<ModuleFormLang>("fr");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof SubmoduleFormValues>(key: K, value: SubmoduleFormValues[K]) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function updateLabel(lang: ModuleFormLang, value: string) {
    setValues((prev) => ({ ...prev, label: { ...prev.label, [lang]: value } }));
  }

  async function save() {
    setError(null);

    if (mode === "create") {
      if (!values.moduleId) {
        setError("Sélectionnez le module parent.");
        return;
      }
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(values.code.trim())) {
        setError("Le code doit être en minuscules, chiffres et tirets.");
        return;
      }
    }
    if (!values.label.fr.trim()) {
      setError("Le libellé en français est requis.");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(
        mode === "edit" ? `/api/admin/submodules/${submoduleId}` : "/api/admin/submodules",
        {
          method: mode === "edit" ? "PATCH" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            ...(mode === "create"
              ? { moduleId: values.moduleId, code: values.code.trim() }
              : {}),
            order: Number(values.order),
            examQuota: Number(values.examQuota),
            label: values.label,
            description: values.description,
          }),
        },
      );
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(data.error || "error");
      router.push("/admin/submodules");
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
          <div className="sm:col-span-2">
            <Label htmlFor="submodule-module">Module parent</Label>
            <Select
              id="submodule-module"
              value={values.moduleId}
              onChange={(e) => update("moduleId", e.target.value)}
              disabled={mode === "edit"}
            >
              {modules.map((mod) => (
                <option key={mod.id} value={mod.id}>
                  {mod.label} · {mod.code}
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label htmlFor="submodule-code">Code</Label>
            <Input
              id="submodule-code"
              value={values.code}
              onChange={(e) => update("code", e.target.value)}
              placeholder="droits-situations"
              disabled={mode === "edit"}
              className="font-mono"
            />
            <p className="mt-1.5 text-xs text-muted">
              {mode === "edit"
                ? "Le code ne peut pas être modifié après création."
                : "Minuscules, chiffres et tirets. Utilisé dans les URL."}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label htmlFor="submodule-order">Ordre</Label>
              <Input
                id="submodule-order"
                type="number"
                min={0}
                value={values.order}
                onChange={(e) => update("order", Number(e.target.value))}
              />
            </div>
            <div>
              <Label htmlFor="submodule-quota">Quota examen</Label>
              <Input
                id="submodule-quota"
                type="number"
                min={0}
                value={values.examQuota}
                onChange={(e) => update("examQuota", Number(e.target.value))}
              />
            </div>
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">Libellés</h2>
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
            <Label htmlFor="submodule-label">
              Libellé · {LANG_LABELS[activeLang].native}
              {activeLang === "fr" ? " (obligatoire)" : ""}
            </Label>
            <Input
              id="submodule-label"
              value={values.label[activeLang]}
              onChange={(e) => updateLabel(activeLang, e.target.value)}
              dir={activeLang === "ar" ? "rtl" : "ltr"}
            />
          </div>
          <div>
            <Label htmlFor="submodule-description">Description</Label>
            <Textarea
              id="submodule-description"
              rows={3}
              value={values.description}
              onChange={(e) => update("description", e.target.value)}
            />
            <p className="mt-1.5 text-xs text-muted">
              Description affichée sur la page publique du module.
            </p>
          </div>
        </div>
      </section>

      <FieldError>{error}</FieldError>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? "Enregistrement…" : "Enregistrer"}
        </Button>
        <Button
          variant="outline"
          onClick={() => router.push("/admin/submodules")}
          disabled={saving}
        >
          Annuler
        </Button>
      </div>
    </div>
  );
}
