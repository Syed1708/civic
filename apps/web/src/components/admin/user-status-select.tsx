"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Select } from "@/components/ui/select";
import { useLang } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";
import type { TranslationKey } from "@civic/i18n";

const OPTIONS: { value: string; labelKey: TranslationKey }[] = [
  { value: "ACTIVE", labelKey: "userStatus.active" },
  { value: "INACTIVE", labelKey: "userStatus.inactive" },
  { value: "SUSPENDED", labelKey: "userStatus.suspended" },
];

const STATUS_CLASS: Record<string, string> = {
  ACTIVE: "border-green-200 bg-ok-50 text-ok-700",
  INACTIVE: "border-line bg-white text-ink-soft",
  SUSPENDED: "border-red-200 bg-bad-50 text-bad-700",
};

export function UserStatusSelect({
  userId,
  status,
  isSelf,
}: {
  userId: string;
  status: string;
  isSelf: boolean;
}) {
  const router = useRouter();
  const { t } = useLang();
  const [value, setValue] = useState(status);
  const [saving, setSaving] = useState(false);

  async function change(nextStatus: string) {
    if (nextStatus !== "ACTIVE") {
      const message =
        nextStatus === "SUSPENDED"
          ? t("admin.confirmSuspendUser")
          : t("admin.confirmDeactivateUser");
      if (!window.confirm(message)) return;
    }

    const previous = value;
    setValue(nextStatus);
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        throw new Error(localizeApiError(data.error, t) || t("admin.updateFailed"));
      }
      router.refresh();
    } catch (error) {
      setValue(previous);
      window.alert(error instanceof Error ? error.message : t("admin.updateFailed"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Select
        value={value}
        disabled={isSelf || saving}
        onChange={(event) => void change(event.target.value)}
        aria-label={t("admin.status")}
        title={isSelf ? t("admin.cantEditOwnStatus") : undefined}
        className={cn(
          "h-9 w-40 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-60",
          STATUS_CLASS[value] ?? STATUS_CLASS.ACTIVE,
        )}
      >
        {OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {t(option.labelKey)}
          </option>
        ))}
      </Select>
      {saving ? <Loader2 className="size-4 shrink-0 animate-spin text-muted" /> : null}
    </div>
  );
}
