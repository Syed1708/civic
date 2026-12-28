"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowUp,
  ClipboardList,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Sparkles,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { MAX_GENERATE_COUNT, type MockTestItemRow } from "@/lib/admin-mock-tests-shared";
import { useLang } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";

const iconButton =
  "grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted transition-colors hover:border-brand-300 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40";

type ItemAction = "toggle" | "up" | "down" | "regenerate" | "delete";

export function MockTestItems({
  examTypeId,
  items,
  expectedCount,
}: {
  examTypeId: string;
  items: MockTestItemRow[];
  expectedCount: number | null;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [count, setCount] = useState(10);
  const [generating, setGenerating] = useState(false);
  const [busy, setBusy] = useState<{ id: string; action: ItemAction } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const activeCount = items.filter((item) => item.isActive).length;
  const inactiveCount = items.length - activeCount;

  async function api(url: string, init: RequestInit = {}) {
    const response = await fetch(url, {
      headers: { "Content-Type": "application/json" },
      ...init,
    });
    const data = (await response.json()) as { error?: string };
    if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("common.error"));
    return data;
  }

  async function generate() {
    setError(null);
    if (!Number.isInteger(count) || count < 1 || count > MAX_GENERATE_COUNT) {
      setError(t("admin.generateCountError", { max: MAX_GENERATE_COUNT }));
      return;
    }

    setGenerating(true);
    try {
      await api("/api/admin/mock-tests/items", {
        method: "POST",
        body: JSON.stringify({ examTypeId, count }),
      });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setGenerating(false);
    }
  }

  async function runAction(item: MockTestItemRow, action: ItemAction) {
    setError(null);
    const label = t("exam.mockNumber", { number: item.order + 1 });

    if (action === "regenerate") {
      if (!window.confirm(t("admin.confirmRegenerate", { label }))) {
        return;
      }
    }
    if (action === "delete") {
      if (!window.confirm(t("admin.confirmDeleteMockTest", { label }))) {
        return;
      }
    }

    setBusy({ id: item.id, action });
    try {
      if (action === "toggle") {
        await api(`/api/admin/mock-tests/items/${item.id}`, {
          method: "PATCH",
          body: JSON.stringify({ isActive: !item.isActive }),
        });
      } else if (action === "up" || action === "down") {
        await api("/api/admin/mock-tests/items/reorder", {
          method: "POST",
          body: JSON.stringify({ id: item.id, direction: action }),
        });
      } else if (action === "regenerate") {
        await api(`/api/admin/mock-tests/items/${item.id}/regenerate`, {
          method: "POST",
        });
      } else {
        await api(`/api/admin/mock-tests/items/${item.id}`, { method: "DELETE" });
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  const rowLocked = busy !== null || generating;

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line bg-brand-50/30 px-5 py-4">
        <div>
          <h2 className="text-sm font-bold text-ink">{t("admin.mockTestCatalogue")}</h2>
          <p className="mt-1 max-w-xl text-xs leading-relaxed text-muted">
            {t("admin.mockTestCatalogueHint")}
          </p>
        </div>
        <div className="flex items-center gap-3 text-[11px] font-bold">
          <span className="inline-flex items-center gap-1.5 text-ok-700">
            <span className="size-1.5 rounded-full bg-ok-500" />
            {t("admin.activeCount", { count: activeCount })}
          </span>
          <span className="inline-flex items-center gap-1.5 text-muted">
            <span className="size-1.5 rounded-full bg-line-strong" />
            {t("admin.inactiveCount", { count: inactiveCount })}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line bg-surface-muted/40 px-5 py-4">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-accent ring-1 ring-line">
            <Sparkles className="size-4" />
          </span>
          <div>
            <p className="text-sm font-bold text-ink">{t("admin.generateNewExams")}</p>
            <p className="mt-0.5 text-xs text-muted">{t("admin.generateHint")}</p>
          </div>
        </div>

        <div className="flex items-end gap-2">
          <div>
            <Label htmlFor="mock-test-generate-count" className="mb-1 text-xs">
              {t("admin.numberLabel")}
            </Label>
            <Input
              id="mock-test-generate-count"
              type="number"
              min={1}
              max={MAX_GENERATE_COUNT}
              value={Number.isFinite(count) ? count : ""}
              onChange={(e) =>
                setCount(e.target.value === "" ? Number.NaN : Number(e.target.value))
              }
              disabled={generating}
              className="h-10 w-24"
            />
          </div>
          <Button
            type="button"
            size="sm"
            onClick={generate}
            disabled={generating || busy !== null}
            className="h-10 px-4"
          >
            {generating ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Sparkles className="size-4" />
            )}
            {generating ? t("admin.generating") : t("admin.generate")}
          </Button>
        </div>
      </div>

      {error ? (
        <div className="border-b border-bad-100 bg-bad-50/60 px-5 py-2.5 text-xs font-semibold text-bad-700">
          {error}
        </div>
      ) : null}

      {items.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 px-5 py-12 text-center">
          <span className="grid size-11 place-items-center rounded-2xl bg-surface-strong text-muted">
            <ClipboardList className="size-5" />
          </span>
          <p className="text-sm font-bold text-ink">{t("admin.noMockTestsGenerated")}</p>
          <p className="max-w-sm text-xs leading-relaxed text-muted">
            {t("admin.noMockTestsHint")}
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item, index) => {
            const actionBusy = busy?.id === item.id ? busy.action : null;

            return (
              <li
                key={item.id}
                className={cn(
                  "flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-muted/60",
                  !item.isActive && "opacity-75",
                )}
              >
                <span
                  className={cn(
                    "grid size-10 shrink-0 place-items-center rounded-xl font-mono text-xs font-extrabold",
                    item.isActive
                      ? "bg-brand-50 text-accent ring-1 ring-accent/20"
                      : "bg-surface-strong text-muted",
                  )}
                >
                  #{item.order + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-ink">
                      {t("exam.mockNumber", { number: item.order + 1 })}
                    </p>
                    <Badge tone={item.isActive ? "ok" : "neutral"}>
                      {item.isActive ? t("common.active") : t("common.inactive")}
                    </Badge>
                    {expectedCount != null && item.questionCount !== expectedCount ? (
                      <Badge tone="bad">
                        {t("admin.questionsRatio", {
                          questions: item.questionCount,
                          expected: expectedCount,
                        })}
                      </Badge>
                    ) : null}
                  </div>
                  <p className="mt-0.5 text-xs text-muted">
                    {t("admin.pregeneratedNote", { count: item.questionCount })}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => runAction(item, "toggle")}
                    disabled={rowLocked}
                    title={
                      item.isActive ? t("admin.hideFromLearners") : t("admin.showToLearners")
                    }
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
                      item.isActive
                        ? "border-ok-200 bg-ok-50 text-ok-700 hover:border-ok-500"
                        : "border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
                    )}
                  >
                    {actionBusy === "toggle" ? (
                      <Loader2 className="size-3.5 animate-spin" />
                    ) : item.isActive ? (
                      <Eye className="size-3.5" />
                    ) : (
                      <EyeOff className="size-3.5" />
                    )}
                    {item.isActive ? t("common.active") : t("common.inactive")}
                  </button>

                  <div className="ml-1 flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={t("common.moveUp")}
                      title={t("common.moveUp")}
                      disabled={rowLocked || index === 0}
                      onClick={() => runAction(item, "up")}
                      className={iconButton}
                    >
                      {actionBusy === "up" ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <ArrowUp className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={t("common.moveDown")}
                      title={t("common.moveDown")}
                      disabled={rowLocked || index === items.length - 1}
                      onClick={() => runAction(item, "down")}
                      className={iconButton}
                    >
                      {actionBusy === "down" ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <ArrowDown className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={t("admin.regenerate")}
                      title={t("admin.regenerateTitle")}
                      disabled={rowLocked}
                      onClick={() => runAction(item, "regenerate")}
                      className={iconButton}
                    >
                      {actionBusy === "regenerate" ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <RefreshCw className="size-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      aria-label={t("common.delete")}
                      title={t("common.delete")}
                      disabled={rowLocked}
                      onClick={() => runAction(item, "delete")}
                      className={cn(
                        iconButton,
                        "hover:border-bad-500/40 hover:text-bad-700",
                      )}
                    >
                      {actionBusy === "delete" ? (
                        <Loader2 className="size-3.5 animate-spin" />
                      ) : (
                        <Trash2 className="size-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
