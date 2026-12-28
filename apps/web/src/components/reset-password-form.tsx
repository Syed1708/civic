"use client";

import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";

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
    <div className="w-full">
      <h1 className="text-[1.9rem] font-semibold leading-tight tracking-tight text-ink">
        {t("auth.resetTitle")}
      </h1>

      {invalidToken ? (
        <>
          <p className="mt-5 rounded-xl border border-bad-200 bg-bad-50/70 p-4 text-sm leading-relaxed text-bad-800">
            {t("auth.resetInvalidToken")}
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/forgot-password"
              className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              {t("auth.forgotCta")}
            </Link>
          </div>
        </>
      ) : done ? (
        <>
          <p className="mt-5 rounded-xl border border-ok-200 bg-ok-50/70 p-4 text-sm leading-relaxed text-ok-900">
            {t("auth.resetSuccess")}
          </p>
          <div className="mt-6 flex justify-center">
            <Link
              href="/login"
              className="inline-flex h-11 items-center rounded-xl bg-primary px-5 text-sm font-semibold text-white transition-colors hover:bg-primary-hover"
            >
              {t("auth.backToLogin")}
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.resetSubtitle")}</p>
          <form onSubmit={handleSubmit} className="mt-7 grid gap-4">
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
            {error ? (
              <p
                role="alert"
                className="rounded-xl border border-bad-200 bg-bad-50/70 px-3.5 py-2.5 text-sm font-medium leading-relaxed text-bad-800"
              >
                {error}
              </p>
            ) : null}
            <Button type="submit" size="lg" disabled={busy} className="w-full">
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {t("auth.resetCta")}
            </Button>
          </form>
        </>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-accent hover:underline">
          {t("auth.backToLogin")}
        </Link>
      </p>
    </div>
  );
}
