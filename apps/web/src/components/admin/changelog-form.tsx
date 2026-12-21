"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LANG_LABELS, type Lang } from "@civic/core";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";

export interface ChangelogFormValues {
  version: string;
  titleFr: string;
  titleBn: string;
  titleEn: string;
  titleAr: string;
  bodyFr: string;
  bodyBn: string;
  bodyEn: string;
  bodyAr: string;
}

const LANGUAGE_FIELDS: {
  lang: Exclude<Lang, "ps">;
  titleKey: keyof ChangelogFormValues;
  bodyKey: keyof ChangelogFormValues;
}[] = [
  { lang: "fr", titleKey: "titleFr", bodyKey: "bodyFr" },
  { lang: "bn", titleKey: "titleBn", bodyKey: "bodyBn" },
  { lang: "en", titleKey: "titleEn", bodyKey: "bodyEn" },
  { lang: "ar", titleKey: "titleAr", bodyKey: "bodyAr" },
];

const inputClass =
  "h-11 w-full rounded-xl border border-line bg-white px-3.5 text-sm text-ink placeholder:text-muted focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100";

export function ChangelogForm({
  id,
  initial,
}: {
  id?: string;
  initial: ChangelogFormValues;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [values, setValues] = useState<ChangelogFormValues>(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update(key: keyof ChangelogFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(id ? `/api/admin/changelog/${id}` : "/api/admin/changelog", {
        method: id ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (!response.ok) {
        setError(
          typeof data.error === "string" && data.error ? data.error : t("common.error"),
        );
        return;
      }
      router.push("/admin/changelog");
      router.refresh();
    } catch {
      setError(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <section className="card space-y-4 p-5">
        <label className="grid max-w-xs gap-1.5">
          <span className="text-xs font-bold text-ink-soft">
            {t("admin.changelogVersionLabel")}
          </span>
          <input
            type="text"
            value={values.version}
            onChange={(event) => update("version", event.target.value)}
            maxLength={40}
            required
            placeholder="2026.12"
            className={inputClass}
          />
        </label>
        <p className="text-xs leading-relaxed text-muted">
          {t("admin.changelogLanguageHint")}
        </p>
      </section>

      {LANGUAGE_FIELDS.map((field) => (
        <section key={field.lang} className="card space-y-4 p-5">
          <h2 className="text-sm font-extrabold text-ink">
            {LANG_LABELS[field.lang].native}
          </h2>
          <label className="grid gap-1.5">
            <span className="text-xs font-bold text-ink-soft">
              {t("admin.changelogTitleLabel")}
            </span>
            <input
              type="text"
              value={String(values[field.titleKey] ?? "")}
              onChange={(event) => update(field.titleKey, event.target.value)}
              maxLength={200}
              required={field.lang === "fr"}
              className={inputClass}
            />
          </label>
          <label className="grid gap-1.5">
            <span className="text-xs font-bold text-ink-soft">
              {t("admin.changelogBodyLabel")}
            </span>
            <textarea
              value={String(values[field.bodyKey] ?? "")}
              onChange={(event) => update(field.bodyKey, event.target.value)}
              rows={5}
              maxLength={20000}
              required={field.lang === "fr"}
              className="w-full resize-y rounded-xl border border-line bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-muted focus:border-brand-400 focus:outline-none focus:ring-4 focus:ring-brand-100"
            />
          </label>
        </section>
      ))}

      {error ? <p className="text-sm font-semibold text-bad-700">{error}</p> : null}

      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button type="button" variant="outline" onClick={() => router.push("/admin/changelog")}>
          {t("common.cancel")}
        </Button>
        <Button type="submit" disabled={busy}>
          {busy ? t("common.saving") : t("common.save")}
        </Button>
      </div>
    </form>
  );
}
