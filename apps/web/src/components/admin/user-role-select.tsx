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
  { value: "LEARNER", labelKey: "role.learner" },
  { value: "EDITOR", labelKey: "role.editor" },
  { value: "ADMIN", labelKey: "role.admin" },
];

const ROLE_CLASS: Record<string, string> = {
  LEARNER: "border-line bg-white text-ink",
  EDITOR: "border-brand-200 bg-brand-50 text-brand-800",
  ADMIN: "border-green-200 bg-ok-50 text-ok-700",
};

export function UserRoleSelect({
  userId,
  role,
  isSelf,
}: {
  userId: string;
  role: string;
  isSelf: boolean;
}) {
  const router = useRouter();
  const { t } = useLang();
  const [value, setValue] = useState(role);
  const [saving, setSaving] = useState(false);

  async function change(nextRole: string) {
    const previous = value;
    setValue(nextRole);
    setSaving(true);
    try {
      const response = await fetch(`/api/admin/users/${userId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: nextRole }),
      });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) throw new Error(localizeApiError(data.error, t) || t("admin.updateFailed"));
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
        aria-label={t("admin.role")}
        title={isSelf ? t("admin.cantEditOwnRole") : undefined}
        className={cn(
          "h-9 w-40 text-xs font-bold disabled:cursor-not-allowed disabled:opacity-60",
          ROLE_CLASS[value] ?? ROLE_CLASS.LEARNER,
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
