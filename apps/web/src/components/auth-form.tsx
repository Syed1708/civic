"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/components/language-provider";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/input";
import { TurnstileWidget, useCaptchaToken } from "@/components/turnstile-widget";
import type { TranslationKey } from "@civic/i18n";

const AUTH_ERROR_KEYS: Record<string, TranslationKey> = {
  "Invalid email or password": "auth.invalidCredentials",
  "Invalid email": "auth.invalidEmail",
  "User already exists.": "auth.emailTaken",
  "User already exists. Use another email.": "auth.emailTaken",
  "Password too short": "auth.passwordTooShort",
  "Password too long": "auth.passwordTooLong",
  "Email not verified": "auth.emailNotVerified",
  "Captcha verification failed": "captcha.failed",
  "Missing CAPTCHA response": "captcha.required",
};

function authErrorMessage(
  message: string | undefined,
  t: (key: TranslationKey) => string,
): string {
  if (!message) return t("common.error");
  const key = AUTH_ERROR_KEYS[message];
  return key ? t(key) : message;
}

export function AuthForm({
  mode,
  googleEnabled,
  initialError,
  initialSuccess,
}: {
  mode: "login" | "register";
  googleEnabled: boolean;
  initialError?: string;
  initialSuccess?: string;
}) {
  const { t } = useLang();
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(initialError ?? null);
  const [success, setSuccess] = useState<string | null>(initialSuccess ?? null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const captcha = useCaptchaToken();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (captcha.siteKey && !captcha.token) {
      setError(t("captcha.required"));
      return;
    }
    setBusy(true);
    const captchaOptions = captcha.token
      ? { headers: { "x-captcha-response": captcha.token } }
      : undefined;

    try {
      if (mode === "register") {
        const result = await authClient.signUp.email(
          {
            name,
            email,
            password,
            callbackURL: "/login?verified=1",
          },
          captchaOptions,
        );
        if (result.error) throw new Error(authErrorMessage(result.error.message, t));
        if (!result.data?.token) {
          setSuccess(t("auth.registerVerifySent"));
          return;
        }
      } else {
        const result = await authClient.signIn.email(
          {
            email,
            password,
            callbackURL: "/login?verified=1",
          },
          captchaOptions,
        );
        if (result.error) throw new Error(authErrorMessage(result.error.message, t));
      }
      router.push("/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
    } finally {
      setBusy(false);
      if (captcha.siteKey) captcha.reset();
    }
  }

  async function handleGoogle() {
    setError(null);
    setSuccess(null);
    setGoogleBusy(true);
    try {
      const result = await authClient.signIn.social({
        provider: "google",
        callbackURL: "/dashboard",
        errorCallbackURL: mode === "login" ? "/login" : "/register",
      });
      if (result?.error) {
        setError(authErrorMessage(result.error.message, t));
        setGoogleBusy(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
      setGoogleBusy(false);
    }
  }

  return (
    <div className="w-full max-w-[25rem]">
      <h1 className="text-[1.9rem] font-semibold leading-tight tracking-tight text-ink">
        {mode === "login" ? t("auth.loginTitle") : t("auth.registerTitle")}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        {mode === "login" ? t("auth.loginSubtitle") : t("auth.registerSubtitle")}
      </p>

      {googleEnabled ? (
        <>
          <button
            type="button"
            onClick={handleGoogle}
            disabled={googleBusy}
            className="mt-7 flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-field-border bg-surface text-sm font-semibold text-ink transition-colors hover:border-accent/60 hover:bg-surface-muted disabled:opacity-60"
          >
            {googleBusy ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
                <path fill="#4285F4" d="M23 12.2c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5Z" />
                <path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5Z" />
                <path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3Z" />
                <path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 6.9 9 4.8 12 4.8Z" />
              </svg>
            )}
            {t("auth.continueGoogle")}
          </button>

          <div className="my-6 flex items-center gap-3">
            <span className="h-px flex-1 bg-line" />
            <span className="text-xs font-medium text-muted">{t("auth.orEmail")}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </>
      ) : null}

      {success ? (
        <p className="mt-5 rounded-xl border border-ok-200 bg-ok-50/70 px-3.5 py-3 text-sm leading-relaxed text-ok-900">
          {success}
        </p>
      ) : null}

      <form onSubmit={handleSubmit} className={`grid gap-4 ${googleEnabled ? "" : "mt-7"}`}>
        {mode === "register" ? (
          <div>
            <Label htmlFor="name">{t("auth.name")}</Label>
            <Input
              id="name"
              autoComplete="name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </div>
        ) : null}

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

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <Label htmlFor="password" className="mb-0">
              {t("auth.password")}
            </Label>
            {mode === "login" ? (
              <Link
                href="/forgot-password"
                className="text-xs font-semibold text-accent hover:underline"
              >
                {t("auth.forgotPassword")}
              </Link>
            ) : null}
          </div>
          <Input
            id="password"
            type="password"
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
          {mode === "register" ? (
            <p className="mt-1.5 text-xs text-muted">{t("auth.passwordHint")}</p>
          ) : null}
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

        <Button type="submit" size="lg" disabled={busy} className="w-full">
          {busy ? <Loader2 className="size-4 animate-spin" /> : null}
          {mode === "login" ? t("auth.signInCta") : t("auth.signUpCta")}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        {mode === "login" ? t("auth.noAccount") : t("auth.haveAccount")}{" "}
        <Link
          href={mode === "login" ? "/register" : "/login"}
          className="font-semibold text-accent hover:underline"
        >
          {mode === "login" ? t("nav.signUp") : t("nav.signIn")}
        </Link>
      </p>
    </div>
  );
}
