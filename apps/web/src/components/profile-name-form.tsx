"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Save } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";

export function ProfileNameForm({ initialName }: { initialName: string }) {
  const { t } = useLang();
  const router = useRouter();
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) return;
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      const result = await authClient.updateUser({ name: trimmed });
      if (result.error) throw new Error(result.error.message ?? t("common.error"));
      setName(trimmed);
      setSaved(true);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const dirty = name.trim() !== initialName && name.trim().length > 0;

  return (
    <form onSubmit={handleSubmit} className="grid gap-3">
      <div>
        <Label htmlFor="profile-name">{t("profile.displayName")}</Label>
        <Input
          id="profile-name"
          autoComplete="name"
          required
          maxLength={80}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            setSaved(false);
          }}
        />
      </div>
      <FieldError>{error}</FieldError>
      <div className="flex items-center justify-between gap-3">
        {saved ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-ok-700">
            <Check className="size-3.5" />
            {t("common.saved")}
          </span>
        ) : (
          <span />
        )}
        <Button type="submit" size="sm" disabled={busy || !dirty}>
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          {busy ? t("common.saving") : t("common.save")}
        </Button>
      </div>
    </form>
  );
}
