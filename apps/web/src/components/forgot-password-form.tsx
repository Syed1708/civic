"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { TurnstileWidget, useCaptchaToken } from "@/components/turnstile-widget";

export function ForgotPasswordForm({ emailConfigured }: { emailConfigured: boolean }) {
  const { t } = useLang();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const captcha = useCaptchaToken();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    if (captcha.siteKey && !captcha.token) {
      setError(t("captcha.required"));
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.requestPasswordReset(
        { email, redirectTo: "/reset-password" },
        captcha.token ? { headers: { "x-captcha-response": captcha.token } } : undefined,
      );
      if (result.error) {
        const message = result.error.message ?? "";
        if (message === "Captcha verification failed") throw new Error(t("captcha.failed"));
        if (message === "Missing CAPTCHA response") throw new Error(t("captcha.required"));
        throw new Error(message || t("common.error"));
      }
      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
      if (captcha.siteKey) captcha.reset();
    }
  }

  return (
    <div className="w-full">
      <h1 className="text-[1.9rem] font-semibold leading-tight tracking-tight text-ink">
        {t("auth.forgotTitle")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">{t("auth.forgotSubtitle")}</p>

      {!emailConfigured ? (
        <p className="mt-5 rounded-xl border border-warn-200 bg-warn-50 px-3.5 py-3 text-xs font-semibold leading-relaxed text-warn-800">
          {t("auth.forgotUnavailable")}
        </p>
      ) : null}

      {sent ? (
        <p className="mt-6 rounded-xl border border-ok-200 bg-ok-50/70 p-4 text-sm leading-relaxed text-ok-900">
          {t("auth.forgotSent")}
        </p>
      ) : (
        <form onSubmit={handleSubmit} className="mt-7 grid gap-4">
          <div>
            <Label htmlFor="email">{t("auth.email")}</Label>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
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
          {captcha.siteKey ? (
            <TurnstileWidget
              siteKey={captcha.siteKey}
              onToken={captcha.setToken}
              resetKey={captcha.resetKey}
            />
          ) : null}
          <Button type="submit" size="lg" disabled={busy || !emailConfigured} className="w-full">
            {busy ? <Loader2 className="size-4 animate-spin" /> : null}
            {t("auth.forgotCta")}
          </Button>
        </form>
      )}

      <p className="mt-6 text-center text-sm text-muted">
        <Link href="/login" className="font-semibold text-accent hover:underline">
          {t("auth.backToLogin")}
        </Link>
      </p>
    </div>
  );
}
