"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/language-provider";

export function ChangelogDeleteButton({ id }: { id: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function remove() {
    if (!window.confirm(t("admin.changelogDeleteConfirm"))) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/changelog/${id}`, { method: "DELETE" });
      const data = (await response.json().catch(() => ({}))) as { error?: unknown };
      if (!response.ok) {
        setError(typeof data.error === "string" && data.error ? data.error : t("common.error"));
        return;
      }
      router.refresh();
    } catch {
      setError(t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      {error ? <span className="text-xs font-semibold text-bad-700">{error}</span> : null}
      <Button type="button" size="sm" variant="outline" onClick={remove} disabled={busy}>
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4 text-bad-700" />}
        {t("common.delete")}
      </Button>
    </div>
  );
}
