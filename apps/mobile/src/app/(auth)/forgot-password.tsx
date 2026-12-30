import * as Linking from "expo-linking";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AuthLoadError, AuthLoading } from "@/components/auth/AuthConfigState";
import { AuthNotice } from "@/components/auth/AuthNotice";
import { AuthShell } from "@/components/auth/AuthShell";
import { TurnstileWidget } from "@/components/auth/TurnstileWidget";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { TextLink } from "@/components/ui/TextLink";
import { authClient } from "@/lib/auth-client";
import { useMobileConfig } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";

export default function ForgotPasswordScreen() {
  const { t } = useLang();
  const router = useRouter();
  const { data: config, isPending, isError, refetch } = useMobileConfig();

  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  if (isPending) {
    return <AuthLoading title={t("auth.forgotTitle")} subtitle={t("auth.forgotSubtitle")} />;
  }
  if (isError || !config) {
    return <AuthLoadError onRetry={() => void refetch()} />;
  }

  const captchaSiteKey = config.captchaEnabled ? config.captchaSiteKey : null;
  const emailConfigured = config.emailConfigured;

  async function handleSubmit() {
    if (busy) return;
    setError(null);
    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (captchaSiteKey && !captchaToken) {
      setError(t("captcha.required"));
      return;
    }
    setBusy(true);
    try {
      const result = await authClient.requestPasswordReset(
        { email: cleanEmail, redirectTo: Linking.createURL("/reset-password") },
        captchaToken ? { headers: { "x-captcha-response": captchaToken } } : undefined,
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
      if (captchaSiteKey) {
        setCaptchaToken(null);
        setCaptchaResetKey((key) => key + 1);
      }
    }
  }

  return (
    <AuthShell title={t("auth.forgotTitle")} subtitle={t("auth.forgotSubtitle")}>
      {!emailConfigured ? (
        <AuthNotice tone="warning">{t("auth.forgotUnavailable")}</AuthNotice>
      ) : null}

      {sent ? (
        <>
          <AuthNotice tone="success">{t("auth.forgotSent")}</AuthNotice>
          <Button
            title={t("auth.backToLogin")}
            size="lg"
            fullWidth
            onPress={() => router.replace("/login")}
          />
        </>
      ) : (
        <View style={{ gap: 16 }}>
          <Input
            label={t("auth.email")}
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            autoComplete="email"
            textContentType="emailAddress"
            returnKeyType="done"
          />
          {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
          {captchaSiteKey ? (
            <TurnstileWidget
              key={captchaResetKey}
              siteKey={captchaSiteKey}
              onToken={setCaptchaToken}
            />
          ) : null}
          <Button
            title={t("auth.forgotCta")}
            size="lg"
            fullWidth
            loading={busy}
            disabled={busy || !emailConfigured}
            onPress={() => void handleSubmit()}
          />
        </View>
      )}

      <TextLink label={t("auth.backToLogin")} onPress={() => router.replace("/login")} />
    </AuthShell>
  );
}
