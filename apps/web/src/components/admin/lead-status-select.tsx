"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Select } from "@/components/ui/select";
import { useLang } from "@/components/language-provider";
import {
  LEAD_STATUSES,
  LEAD_STATUS_KEYS,
  isLeadStatus,
  type LeadStatus,
} from "@/lib/b2b-shared";

export function LeadStatusSelect({ leadId, status }: { leadId: string; status: LeadStatus }) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function update(value: string) {
    if (!isLeadStatus(value) || value === status || busy) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: value }),
      });
      const data = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (!response.ok) {
        setError(
          typeof data.error === "string" && data.error
            ? data.error
            : t("admin.leadUpdateError"),
        );
        return;
      }
      router.refresh();
    } catch {
      setError(t("admin.leadUpdateError"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Select
        value={status}
        onChange={(event) => update(event.target.value)}
        disabled={busy}
        aria-label={t("admin.leadStatusLabel")}
        className="h-9 w-44 text-xs"
      >
        {LEAD_STATUSES.map((value) => (
          <option key={value} value={value}>
            {t(LEAD_STATUS_KEYS[value])}
          </option>
        ))}
      </Select>
      {error ? <span className="text-[11px] font-semibold text-bad-700">{error}</span> : null}
    </div>
  );
}
