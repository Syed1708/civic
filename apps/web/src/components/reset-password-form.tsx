"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";

export function ResetPasswordForm() {
  const { t } = useLang();
  const searchParams = useSearchParams();
  const token = searchParams.get("token");
  const queryError = searchParams.get("error");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  const invalidToken = !token || Boolean(queryError);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!token) return;
    setError(null);
    if (password !== confirm) {
      setError(t("auth.passwordsDontMatch"));
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.resetPassword({ newPassword: password, token });
      if (result.error) throw new Error(result.error.message ?? t("common.error"));
      setDone(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="w-full max-w-sm">
      <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("auth.resetTitle")}</h1>

      {invalidToken ? (
        <>
          <p className="mt-5 rounded-xl border border-bad-500/40 bg-bad-50/60 p-4 text-sm text-bad-700">
            {t("auth.resetInvalidToken")}
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              href="/forgot-password"
              className="inline-flex h-11 items-center rounded-xl bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800"
            >
              {t("auth.forgotCta")}
            </Link>
          </div>
        </>
      ) : done ? (
        <>
          <p className="mt-5 rounded-xl border border-ok-200 bg-ok-50/60 p-4 text-sm text-ok-900">
            {t("auth.resetSuccess")}
          </p>
          <div className="mt-5 flex justify-center">
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-xl bg-brand-700 px-5 text-sm font-bold text-white hover:bg-brand-800"
            >
              {t("auth.backToLogin")}
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="mt-1.5 text-sm text-muted">{t("auth.resetSubtitle")}</p>
          <form onSubmit={handleSubmit} className="mt-6 grid gap-4">
            <div>
              <Label htmlFor="password">{t("auth.newPassword")}</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <p className="mt-1.5 text-xs text-muted">{t("auth.passwordHint")}</p>
            </div>
            <div>
              <Label htmlFor="confirm">{t("auth.confirmPassword")}</Label>
              <Input
                id="confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
            </div>
            <FieldError>{error}</FieldError>
            <Button type="submit" size="lg" disabled={busy} className="w-full">
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {t("auth.resetCta")}
            </Button>
          </form>
        </>
      )}

      <p className="mt-5 text-center text-sm text-muted">
        <Link href="/login" className="font-bold text-brand-700 hover:underline">
          {t("auth.backToLogin")}
        </Link>
      </p>
    </div>
  );
}
