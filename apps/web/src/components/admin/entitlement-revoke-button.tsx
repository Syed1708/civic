"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ban, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/language-provider";
import { localizeApiError } from "@/lib/api-errors";

export function EntitlementRevokeButton({ entitlementId }: { entitlementId: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function revoke() {
    if (!window.confirm(t("admin.revokePremiumConfirm"))) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/entitlements/${entitlementId}/revoke`, {
        method: "POST",
      });
      const data = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        throw new Error(localizeApiError(data.error, t) || t("common.error"));
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1 text-end">
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={revoke}
        disabled={busy}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Ban className="size-4" />}
        {t("admin.revokePremium")}
      </Button>
      {error ? <p className="text-xs font-semibold text-bad-700">{error}</p> : null}
    </div>
  );
}
