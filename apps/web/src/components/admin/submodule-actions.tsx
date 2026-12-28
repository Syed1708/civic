"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, Loader2, Trash2 } from "lucide-react";
import { useLang } from "@/components/language-provider";
import { cn } from "@/lib/utils";
import { localizeApiError } from "@/lib/api-errors";

export function SubmoduleOrderButtons({
  id,
  canUp,
  canDown,
}: {
  id: string;
  canUp: boolean;
  canDown: boolean;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState<"up" | "down" | null>(null);

  async function move(direction: "up" | "down") {
    setBusy(direction);
    try {
      await fetch("/api/admin/submodules/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, direction }),
      });
      router.refresh();
    } finally {
      setBusy(null);
    }
  }

  const base =
    "grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted transition-colors hover:border-brand-300 hover:text-ink disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        aria-label={t("common.moveUp")}
        disabled={!canUp || busy !== null}
        onClick={() => move("up")}
        className={base}
      >
        {busy === "up" ? <Loader2 className="size-3.5 animate-spin" /> : <ArrowUp className="size-3.5" />}
      </button>
      <button
        type="button"
        aria-label={t("common.moveDown")}
        disabled={!canDown || busy !== null}
        onClick={() => move("down")}
        className={base}
      >
        {busy === "down" ? (
          <Loader2 className="size-3.5 animate-spin" />
        ) : (
          <ArrowDown className="size-3.5" />
        )}
      </button>
    </div>
  );
}

export function SubmoduleDeleteButton({
  id,
  label,
  redirectTo,
}: {
  id: string;
  label: string;
  redirectTo?: string;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function remove() {
    if (!window.confirm(t("admin.confirmDeleteSubmodule", { label }))) {
      return;
    }
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/submodules/${id}`, { method: "DELETE" });
      const data = (await response.json()) as { error?: string };
      if (!response.ok) {
        window.alert(localizeApiError(data.error, t) || t("admin.deleteFailed"));
        return;
      }
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={remove}
      disabled={busy}
      aria-label={t("common.delete")}
      className={cn(
        "grid size-8 place-items-center rounded-lg border border-line bg-surface text-muted transition-colors",
        "hover:border-bad-500/40 hover:text-bad-700 disabled:opacity-40",
      )}
    >
      {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Trash2 className="size-3.5" />}
    </button>
  );
}
