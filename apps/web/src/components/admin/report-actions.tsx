"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/language-provider";

export function ReportActions({ reportId }: { reportId: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState<"resolve" | "dismiss" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function update(action: "resolve" | "dismiss") {
    if (busy) return;
    setBusy(action);
    setError(null);
    try {
      const response = await fetch(`/api/admin/reports/${reportId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (!response.ok) {
        setError(
          typeof data.error === "string" && data.error
            ? data.error
            : t("admin.reportActionsError"),
        );
        return;
      }
      router.refresh();
    } catch {
      setError(t("admin.reportActionsError"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => update("resolve")}
          disabled={busy !== null}
        >
          {busy === "resolve" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Check className="size-4 text-ok-700" />
          )}
          {t("admin.reportResolve")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => update("dismiss")}
          disabled={busy !== null}
        >
          {busy === "dismiss" ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <X className="size-4 text-bad-700" />
          )}
          {t("admin.reportDismiss")}
        </Button>
      </div>
      {error ? <p className="text-[11px] font-semibold text-bad-700">{error}</p> : null}
    </div>
  );
}
