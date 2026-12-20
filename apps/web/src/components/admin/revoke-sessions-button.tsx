"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/language-provider";
import { localizeApiError } from "@/lib/api-errors";

export function RevokeSessionsButton({
  userId,
  disabled,
  disabledReason,
}: {
  userId: string;
  disabled?: boolean;
  disabledReason?: string;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  async function revoke() {
    if (!window.confirm(t("admin.revokeSessionsConfirm"))) return;
    setError(null);
    setDone(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}/sessions/revoke`, {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as {
        revoked?: number;
        error?: string;
      };
      if (!response.ok) {
        throw new Error(localizeApiError(data.error, t) || t("common.error"));
      }
      setDone(t("admin.revokeSessionsDone", { count: data.revoked ?? 0 }));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={revoke}
        disabled={busy || disabled}
        title={disabled ? disabledReason : undefined}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
        {t("admin.revokeSessions")}
      </Button>
      {error ? <p className="text-xs font-semibold text-bad-700">{error}</p> : null}
      {done ? <p className="text-xs font-semibold text-ok-700">{done}</p> : null}
    </div>
  );
}
