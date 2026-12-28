"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, KeyRound, Link2, Loader2, Mail, ShieldCheck } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldError } from "@/components/ui/input";

function passwordErrorKey(message: string | undefined) {
  if (!message) return null;
  if (message === "Invalid password") return "profile.wrongPassword" as const;
  if (message === "Password too short") return "auth.passwordTooShort" as const;
  if (message === "Password too long") return "auth.passwordTooLong" as const;
  return null;
}

export function ProfileSecurity({
  hasPassword,
  hasGoogle,
  googleEnabled,
  emailVerified,
  email,
  emailConfigured,
  linkError,
}: {
  hasPassword: boolean;
  hasGoogle: boolean;
  googleEnabled: boolean;
  emailVerified: boolean;
  email: string;
  emailConfigured: boolean;
  linkError: boolean;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  const [verifyBusy, setVerifyBusy] = useState(false);
  const [verifySent, setVerifySent] = useState(false);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function resendVerification() {
    if (verifyBusy) return;
    setVerifyBusy(true);
    setVerifyError(null);
    setVerifySent(false);
    try {
      const result = await authClient.sendVerificationEmail({
        email,
        callbackURL: "/profile?verified=1",
      });
      if (result.error) throw new Error(result.error.message ?? t("common.error"));
      setVerifySent(true);
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setVerifyBusy(false);
    }
  }

  async function connectGoogle() {
    if (googleBusy) return;
    setGoogleBusy(true);
    setGoogleError(null);
    try {
      const result = await authClient.linkSocial({
        provider: "google",
        callbackURL: "/profile",
        errorCallbackURL: "/profile",
      });
      if (result?.error) {
        setGoogleError(result.error.message ?? t("common.error"));
        setGoogleBusy(false);
      }
    } catch {
      setGoogleError(t("common.error"));
      setGoogleBusy(false);
    }
  }

  async function submitPassword(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPassword !== confirmPassword) {
      setError(t("auth.passwordsDontMatch"));
      return;
    }
    const wasSetting = !hasPassword;
    setBusy(true);
    try {
      if (hasPassword) {
        const result = await authClient.changePassword({
          currentPassword,
          newPassword,
        });
        if (result.error) {
          const key = passwordErrorKey(result.error.message);
          throw new Error(key ? t(key) : (result.error.message ?? t("common.error")));
        }
      } else {
        const response = await fetch("/api/account/password", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ newPassword }),
        });
        if (!response.ok) {
          const data = await response.json().catch(() => ({}));
          if (data.error === "password_already_set") {
            throw new Error(t("profile.passwordAlreadySet"));
          }
          if (data.error === "too_short") throw new Error(t("auth.passwordTooShort"));
          if (data.error === "too_long") throw new Error(t("auth.passwordTooLong"));
          throw new Error(t("common.error"));
        }
      }
      setSuccess(wasSetting ? t("profile.passwordSet") : t("profile.passwordUpdated"));
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card overflow-hidden">
      <div className="flex items-start gap-3 border-b border-line px-5 py-4">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
          <ShieldCheck className="size-4" />
        </span>
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-ink">{t("profile.security")}</h2>
          <p className="mt-0.5 text-xs leading-relaxed text-muted">{t("profile.securityHint")}</p>
        </div>
      </div>

      {linkError ? (
        <p className="mx-5 mt-4 rounded-xl border border-bad-500/40 bg-bad-50/60 p-3 text-xs font-semibold text-bad-700">
          {t("profile.linkError")}
        </p>
      ) : null}

      {!emailVerified ? (
        <div className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50/60 p-3">
          <p className="text-xs font-bold text-amber-900">{t("profile.verifyTitle")}</p>
          <p className="mt-1 text-xs leading-relaxed text-amber-800">
            {emailConfigured ? t("profile.verifyBody") : t("profile.verifyUnavailable")}
          </p>
          {emailConfigured ? (
            <div className="mt-2.5 flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={resendVerification}
                disabled={verifyBusy}
              >
                {verifyBusy ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  <Mail className="size-3.5" />
                )}
                {t("profile.verifyCta")}
              </Button>
              {verifySent ? (
                <span className="text-xs font-semibold text-ok-700">{t("profile.verifySent")}</span>
              ) : null}
            </div>
          ) : null}
          {verifyError ? (
            <p className="mt-2 text-xs font-semibold text-bad-700">{verifyError}</p>
          ) : null}
        </div>
      ) : null}

      <div className="divide-y divide-line">
        <div className="flex items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-stone-100 text-ink-soft">
              <Mail className="size-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">{t("profile.providerEmail")}</p>
              <p className="text-xs font-semibold text-muted">
                {hasPassword ? t("profile.connected") : t("profile.notConnected")}
              </p>
            </div>
          </div>
          {hasPassword ? <Check className="size-4 text-ok-700" /> : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-stone-100 text-ink-soft">
              <Link2 className="size-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">{t("profile.providerGoogle")}</p>
              <p className="text-xs font-semibold text-muted">
                {hasGoogle ? t("profile.connected") : t("profile.notConnected")}
              </p>
            </div>
          </div>
          {hasGoogle ? (
            <Check className="size-4 text-ok-700" />
          ) : googleEnabled ? (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={connectGoogle}
              disabled={googleBusy}
            >
              {googleBusy ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Link2 className="size-3.5" />
              )}
              {t("profile.connectGoogle")}
            </Button>
          ) : null}
        </div>
      </div>

      {!hasGoogle && googleEnabled ? (
        <p className="px-5 pb-3 text-xs leading-relaxed text-muted">
          {t("profile.connectGoogleHint")}
        </p>
      ) : null}
      {googleError ? (
        <p className="px-5 pb-3 text-xs font-semibold text-bad-700">{googleError}</p>
      ) : null}

      <div className="border-t border-line px-5 py-4">
        <div className="flex items-center gap-2 text-sm font-bold text-ink">
          <KeyRound className="size-4 text-brand-700" />
          {hasPassword ? t("profile.changePassword") : t("profile.setPassword")}
        </div>
        <p className="mt-1 text-xs leading-relaxed text-muted">
          {hasPassword ? t("profile.changePasswordHint") : t("profile.setPasswordHint")}
        </p>

        <form onSubmit={submitPassword} className="mt-4 grid gap-3">
          {hasPassword ? (
            <div>
              <Label htmlFor="current-password">{t("profile.currentPassword")}</Label>
              <Input
                id="current-password"
                type="password"
                autoComplete="current-password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
              />
            </div>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="new-password">{t("auth.newPassword")}</Label>
              <Input
                id="new-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
            </div>
            <div>
              <Label htmlFor="confirm-password">{t("auth.confirmPassword")}</Label>
              <Input
                id="confirm-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
            </div>
          </div>
          <FieldError>{error}</FieldError>
          {success ? (
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-ok-700">
              <Check className="size-3.5" />
              {success}
            </p>
          ) : null}
          <div className="flex justify-end">
            <Button type="submit" size="sm" disabled={busy}>
              {busy ? <Loader2 className="size-4 animate-spin" /> : null}
              {hasPassword ? t("profile.passwordCta") : t("profile.setPasswordCta")}
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}
