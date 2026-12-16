"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import { scaleTemplate } from "@civic/core";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";
import { useLang } from "@/components/language-provider";
import {
  passMarkFor,
  quotaRowsToTemplate,
  type MockTestFormValues,
  type MockTestQuotaRow,
} from "@/lib/admin-mock-tests-shared";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";

export function MockTestForm({
  examTypeId,
  initial,
  quotaRows,
}: {
  examTypeId: string;
  initial: MockTestFormValues;
  quotaRows: MockTestQuotaRow[];
}) {
  const { t } = useLang();
  const router = useRouter();
  const [values, setValues] = useState<MockTestFormValues>(initial);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function updateNumber(
    key: "questionCount" | "durationMin" | "passPercent",
    raw: string,
  ) {
    setValues((prev) => ({ ...prev, [key]: raw === "" ? Number.NaN : Number(raw) }));
  }

  const questionCount = Number.isFinite(values.questionCount)
    ? Math.max(0, Math.floor(values.questionCount))
    : 0;
  const passPercent = Number.isFinite(values.passPercent) ? values.passPercent : 0;

  const scaled = useMemo(
    () => scaleTemplate(quotaRowsToTemplate(quotaRows), questionCount),
    [quotaRows, questionCount],
  );
  const scaledByCode = useMemo(
    () => new Map(scaled.map((slot) => [slot.submoduleCode, slot.count])),
    [scaled],
  );
  const totalAvailable = quotaRows.reduce((sum, row) => sum + row.available, 0);
  const passMark = passMarkFor(questionCount, passPercent / 100);

  async function save() {
    setError(null);

    if (
      !Number.isInteger(values.questionCount) ||
      values.questionCount < 1 ||
      values.questionCount > 200
    ) {
      setError(t("admin.mockTestCountError"));
      return;
    }
    if (
      !Number.isInteger(values.durationMin) ||
      values.durationMin < 1 ||
      values.durationMin > 300
    ) {
      setError(t("admin.mockTestDurationError"));
      return;
    }
    if (
      !Number.isInteger(values.passPercent) ||
      values.passPercent < 1 ||
      values.passPercent > 100
    ) {
      setError(t("admin.mockTestPassError"));
      return;
    }

    setSaving(true);
    try {
      const response = await fetch(`/api/admin/mock-tests/${examTypeId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionCount: values.questionCount,
          durationMin: values.durationMin,
          passPercent: values.passPercent,
          isActive: values.isActive,
        }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("common.error"));
      router.push("/admin/mock-tests");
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
        <h2 className="text-sm font-bold text-ink">{t("admin.examSettings")}</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div>
            <Label htmlFor="mock-test-count">{t("admin.questionCountLabel")}</Label>
            <Input
              id="mock-test-count"
              type="number"
              min={1}
              max={200}
              value={Number.isFinite(values.questionCount) ? values.questionCount : ""}
              onChange={(e) => updateNumber("questionCount", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="mock-test-duration">{t("admin.durationLabel")}</Label>
            <Input
              id="mock-test-duration"
              type="number"
              min={1}
              max={300}
              value={Number.isFinite(values.durationMin) ? values.durationMin : ""}
              onChange={(e) => updateNumber("durationMin", e.target.value)}
            />
          </div>
          <div>
            <Label htmlFor="mock-test-pass">{t("admin.passRatioLabel")}</Label>
            <Input
              id="mock-test-pass"
              type="number"
              min={1}
              max={100}
              value={Number.isFinite(values.passPercent) ? values.passPercent : ""}
              onChange={(e) => updateNumber("passPercent", e.target.value)}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-4 border-t border-line pt-4">
          <label className="flex items-center gap-2 text-sm font-semibold text-ink">
            <input
              type="checkbox"
              checked={values.isActive}
              onChange={(e) =>
                setValues((prev) => ({ ...prev, isActive: e.target.checked }))
              }
              className="size-4 accent-brand-700"
            />
            {t("admin.examActiveLabel")}
          </label>
          <p className="text-xs text-muted">
            {t("admin.passSummary", {
              pass: passMark,
              total: questionCount || 0,
              percent: passPercent || 0,
            })}
          </p>
        </div>
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-sm font-bold text-ink">{t("admin.quotaPreview")}</h2>
            <p className="mt-0.5 text-xs text-muted">
              {t("admin.quotaPreviewHint", { count: questionCount })}
            </p>
          </div>
          <Link
            href="/admin/submodules"
            className="inline-flex h-8 items-center rounded-lg border border-line bg-white px-2.5 text-xs font-bold text-ink hover:border-brand-300"
          >
            {t("admin.editQuotas")}
          </Link>
        </div>

        {quotaRows.length === 0 ? (
          <p className="px-5 py-6 text-center text-sm text-muted">
            {t("admin.noQuotaDefined")}
          </p>
        ) : (
          <>
            <ul className="divide-y divide-line">
              {quotaRows.map((row) => {
                const count = scaledByCode.get(row.submoduleCode) ?? 0;
                const short = count > row.available;
                return (
                  <li key={row.submoduleCode} className="flex items-center gap-3 px-5 py-2.5">
                    <div className="min-w-0 flex-1">
                      <p
                        className={cn(
                          "truncate text-sm font-semibold",
                          count === 0 ? "text-muted" : "text-ink",
                        )}
                      >
                        {row.labelFr}
                      </p>
                      <p className="font-mono text-[11px] text-muted">
                        {row.moduleCode} / {row.submoduleCode}
                      </p>
                    </div>
                    <span
                      className={cn(
                        "w-8 text-right font-mono text-sm font-bold",
                        short ? "text-red-600" : count === 0 ? "text-muted" : "text-ink",
                      )}
                    >
                      {count}
                    </span>
                    <span className="hidden w-24 text-right text-xs text-muted sm:block">
                      {t("admin.availableCount", { available: row.available })}
                    </span>
                  </li>
                );
              })}
            </ul>
            {totalAvailable < questionCount ? (
              <p className="border-t border-line px-5 py-3 text-xs font-semibold text-amber-700">
                {t("admin.quotaShortage", {
                  available: totalAvailable,
                  requested: questionCount,
                })}
              </p>
            ) : null}
          </>
        )}
      </section>

      <FieldError>{error}</FieldError>

      <div className="flex items-center gap-3">
        <Button onClick={save} disabled={saving}>
          {saving ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {saving ? t("common.saving") : t("common.save")}
        </Button>
        <Button variant="outline" onClick={() => router.push("/admin/mock-tests")} disabled={saving}>
          {t("common.cancel")}
        </Button>
      </div>
    </div>
  );
}
