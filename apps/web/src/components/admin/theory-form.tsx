"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, Trash2 } from "lucide-react";
import { LANG_LABELS } from "@civic/core";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { RichTextEditor } from "@/components/admin/rich-text-editor";
import { useLang } from "@/components/language-provider";
import { isRichTextEmpty } from "@/lib/admin-content-shared";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";
import type { TranslationKey } from "@civic/i18n";

type TheoryLang = "fr" | "bn" | "en" | "ar" | "ps";
type TheoryStatus = "DRAFT" | "REVIEW" | "PUBLISHED" | "RETIRED";

const LANGS: TheoryLang[] = ["fr", "bn", "en", "ar", "ps"];

const STATUSES: { value: TheoryStatus; labelKey: TranslationKey }[] = [
  { value: "DRAFT", labelKey: "status.draft" },
  { value: "REVIEW", labelKey: "status.inReview" },
  { value: "PUBLISHED", labelKey: "status.published" },
  { value: "RETIRED", labelKey: "status.retired" },
];

export interface TheoryFormInitial {
  status: TheoryStatus;
  title: Record<TheoryLang, string>;
  body: Record<TheoryLang, string>;
  readingMinutes: number | null;
}

export function TheoryForm({
  submoduleId,
  initial,
  hasTheory,
}: {
  submoduleId: string;
  initial: TheoryFormInitial;
  hasTheory: boolean;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [values, setValues] = useState<TheoryFormInitial>(initial);
  const [activeLang, setActiveLang] = useState<TheoryLang>("fr");
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateField<K extends "status" | "readingMinutes">(
    key: K,
    value: TheoryFormInitial[K],
  ) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  function updateText(key: "title" | "body", lang: TheoryLang, value: string) {
    setValues((prev) => ({ ...prev, [key]: { ...prev[key], [lang]: value } }));
  }

  async function save() {
    setError(null);
    if (values.status !== "DRAFT" && isRichTextEmpty(values.body.fr)) {
      setError(t("admin.theoryFrenchRequired"));
      setActiveLang("fr");
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/admin/theory/${submoduleId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: values.status,
          title: values.title,
          body: values.body,
          readingMinutes: values.readingMinutes,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("common.error"));
      router.push("/admin/theory");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setSaving(false);
    }
  }

  async function remove() {
    if (!window.confirm(t("admin.confirmDeleteTheory"))) return;
    setDeleting(true);
    try {
      const response = await fetch(`/api/admin/theory/${submoduleId}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        window.alert(localizeApiError(data.error, t) || t("admin.deleteFailed"));
        return;
      }
      router.push("/admin/theory");
      router.refresh();
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <section className="card p-5">
        <h2 className="text-sm font-bold text-ink">{t("admin.publication")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="theory-status">{t("admin.status")}</Label>
            <Select
              id="theory-status"
              value={values.status}
              onChange={(event) => updateField("status", event.target.value as TheoryStatus)}
            >
              {STATUSES.map((status) => (
                <option key={status.value} value={status.value}>
                  {t(status.labelKey)}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="theory-minutes">{t("admin.readingMinutes")}</Label>
            <Input
              id="theory-minutes"
              type="number"
              min={0}
              max={600}
              value={values.readingMinutes ?? ""}
              onChange={(event) =>
                updateField(
                  "readingMinutes",
                  event.target.value === "" ? null : Number(event.target.value),
                )
              }
            />
          </div>
        </div>
      </section>

      <section className="card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-ink">{t("admin.titleAndContent")}</h2>
          <div className="flex flex-wrap gap-1">
            {LANGS.map((lang) => {
              const filled = !isRichTextEmpty(values.body[lang]);
              return (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setActiveLang(lang)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition-colors",
                    activeLang === lang
                      ? "bg-primary text-white"
                      : "border border-line bg-surface text-ink-soft hover:border-brand-300",
                  )}
                >
                  {LANG_LABELS[lang].native}
                  <span
                    className={cn(
                      "size-1.5 rounded-full",
                      filled ? "bg-ok-500" : "bg-line-strong",
                      activeLang === lang && filled ? "bg-surface" : "",
                    )}
                  />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="theory-title">
              {t("admin.titleWithLang", { lang: LANG_LABELS[activeLang].native })}
              {activeLang === "fr" ? ` ${t("admin.recommendedHint")}` : ""}
            </Label>
            <Input
              id="theory-title"
              value={values.title[activeLang]}
              onChange={(event) => updateText("title", activeLang, event.target.value)}
              dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
            />
          </div>

          <div>
            <Label>
              {t("admin.contentWithLang", { lang: LANG_LABELS[activeLang].native })}
              {activeLang === "fr" ? ` ${t("admin.requiredHint")}` : ""}
            </Label>
            <RichTextEditor
              key={activeLang}
              value={values.body[activeLang]}
              onChange={(value) => updateText("body", activeLang, value)}
              dir={activeLang === "ar" || activeLang === "ps" ? "rtl" : "ltr"}
            />
          </div>
        </div>
      </section>

      <FieldError>{error}</FieldError>

      <div className="flex flex-wrap items-center gap-3">
        <Button onClick={save} disabled={saving || deleting}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? t("common.saving") : t("common.save")}
        </Button>
        <Button
          variant="outline"
          onClick={() => router.push("/admin/theory")}
          disabled={saving || deleting}
        >
          {t("common.cancel")}
        </Button>
        {hasTheory ? (
          <Button
            variant="danger"
            onClick={remove}
            disabled={saving || deleting}
            className="ml-auto"
          >
            {deleting ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Trash2 className="size-4" />
            )}
            {t("common.delete")}
          </Button>
        ) : null}
      </div>
    </div>
  );
}
