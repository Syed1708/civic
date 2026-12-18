"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useLang } from "@/components/language-provider";
import { localizeApiError } from "@/lib/api-errors";

export function AccessRequestActions({ requestId }: { requestId: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [duration, setDuration] = useState("90");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function send(action: "approve" | "deny") {
    setError(null);
    setBusy(action);
    try {
      const durationDays = action === "approve" && duration !== "unlimited" ? Number(duration) : null;
      const response = await fetch(`/api/admin/access-requests/${requestId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, durationDays, note }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("common.error"));
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`access-duration-${requestId}`}>{t("admin.accessRequestDuration")}</Label>
          <Select
            id={`access-duration-${requestId}`}
            value={duration}
            onChange={(event) => setDuration(event.target.value)}
          >
            <option value="30">{t("admin.accessRequestDuration30")}</option>
            <option value="90">{t("admin.accessRequestDuration90")}</option>
            <option value="365">{t("admin.accessRequestDuration365")}</option>
            <option value="unlimited">{t("admin.accessRequestDurationUnlimited")}</option>
          </Select>
        </div>
      </div>
      <div>
        <Label htmlFor={`access-note-${requestId}`}>{t("admin.accessRequestNote")}</Label>
        <Textarea
          id={`access-note-${requestId}`}
          rows={2}
          maxLength={1000}
          value={note}
          onChange={(event) => setNote(event.target.value)}
          placeholder={t("admin.accessRequestNotePlaceholder")}
        />
      </div>
      {error ? <p className="text-xs font-semibold text-bad-700">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={() => send("approve")} disabled={busy !== null}>
          {busy === "approve" ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
          {t("admin.accessRequestApprove")}
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => send("deny")}
          disabled={busy !== null}
        >
          {busy === "deny" ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
          {t("admin.accessRequestDeny")}
        </Button>
      </div>
    </div>
  );
}
