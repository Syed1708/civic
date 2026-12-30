import type { MobileConfig } from "@civic/core";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { AuthNotice } from "@/components/auth/AuthNotice";
import { GoogleIcon } from "@/components/auth/GoogleIcon";
import { TurnstileWidget } from "@/components/auth/TurnstileWidget";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { authClient } from "@/lib/auth-client";
import { authErrorMessage } from "@/lib/auth-errors";
import { useLang } from "@/providers/LanguageProvider";
import { useSession } from "@/providers/SessionProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function AuthForm({
  mode,
  config,
  bannerError,
  bannerSuccess,
}: {
  mode: "login" | "register";
  config: MobileConfig;
  bannerError?: string | null;
  bannerSuccess?: string | null;
}) {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();
  const { refetch } = useSession();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [captchaToken, setCaptchaToken] = useState<string | null>(null);
  const [captchaResetKey, setCaptchaResetKey] = useState(0);

  const captchaSiteKey = config.captchaEnabled ? config.captchaSiteKey : null;
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  async function handleSubmit() {
    if (busy || googleBusy) return;
    setError(null);
    setSuccess(null);

    const cleanEmail = email.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setError(t("auth.invalidEmail"));
      return;
    }
    if (mode === "register") {
      if (!name.trim()) {
        setError(t("common.error"));
        return;
      }
      if (password.length < 8) {
        setError(t("auth.passwordTooShort"));
        return;
      }
    }
    if (captchaSiteKey && !captchaToken) {
      setError(t("captcha.required"));
      return;
    }

    const captchaOptions = captchaToken
      ? { headers: { "x-captcha-response": captchaToken } }
      : undefined;

    setBusy(true);
    try {
      if (mode === "register") {
        const result = await authClient.signUp.email(
          {
            name: name.trim(),
            email: cleanEmail,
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
            email: cleanEmail,
            password,
          },
          captchaOptions,
        );
        if (result.error) throw new Error(authErrorMessage(result.error.message, t));
      }
      await refetch();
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

  async function handleGoogle() {
    if (busy || googleBusy) return;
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
        return;
      }
      await refetch();
      setGoogleBusy(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
      setGoogleBusy(false);
    }
  }

  return (
    <View style={{ gap: 16 }}>
      {bannerSuccess ? <AuthNotice tone="success">{bannerSuccess}</AuthNotice> : null}
      {bannerError ? <AuthNotice tone="error">{bannerError}</AuthNotice> : null}

      {config.googleEnabled ? (
        <View style={{ gap: 14 }}>
          <Button
            title={t("auth.continueGoogle")}
            variant="outline"
            size="lg"
            fullWidth
            loading={googleBusy}
            disabled={busy || googleBusy}
            icon={<GoogleIcon />}
            onPress={() => void handleGoogle()}
          />
          <View style={{ flexDirection: rowDir, alignItems: "center", gap: 10 }}>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
            <Text variant="caption" tone="muted">
              {t("auth.orEmail")}
            </Text>
            <View style={{ flex: 1, height: 1, backgroundColor: colors.line }} />
          </View>
        </View>
      ) : null}

      {success ? <AuthNotice tone="success">{success}</AuthNotice> : null}

      {mode === "register" ? (
        <Input
          label={t("auth.name")}
          value={name}
          onChangeText={setName}
          autoComplete="name"
          textContentType="name"
          returnKeyType="next"
        />
      ) : null}

      <Input
        label={t("auth.email")}
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="email-address"
        autoComplete="email"
        textContentType="emailAddress"
        returnKeyType="next"
      />

      <View style={{ gap: 6 }}>
        <View
          style={{
            flexDirection: rowDir,
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <Text variant="label" tone="inkSoft">
            {t("auth.password")}
          </Text>
          {mode === "login" ? (
            <Pressable
              accessibilityRole="link"
              hitSlop={8}
              onPress={() => router.push("/forgot-password")}
            >
              <Text variant="caption" tone="accent" weight="semibold">
                {t("auth.forgotPassword")}
              </Text>
            </Pressable>
          ) : null}
        </View>
        <Input
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          textContentType={mode === "login" ? "password" : "newPassword"}
          returnKeyType="done"
          onSubmitEditing={() => void handleSubmit()}
        />
        {mode === "register" ? (
          <Text variant="caption" tone="muted">
            {t("auth.passwordHint")}
          </Text>
        ) : null}
      </View>

      {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}

      {captchaSiteKey ? (
        <TurnstileWidget
          key={captchaResetKey}
          siteKey={captchaSiteKey}
          onToken={setCaptchaToken}
        />
      ) : null}

      <Button
        title={mode === "login" ? t("auth.signInCta") : t("auth.signUpCta")}
        size="lg"
        fullWidth
        loading={busy}
        disabled={busy || googleBusy}
        onPress={() => void handleSubmit()}
      />

      <View
        style={{
          flexDirection: rowDir,
          flexWrap: "wrap",
          justifyContent: "center",
          alignItems: "center",
          gap: 4,
          paddingTop: 4,
        }}
      >
        <Text variant="bodySm" tone="muted">
          {mode === "login" ? t("auth.noAccount") : t("auth.haveAccount")}
        </Text>
        <Pressable
          accessibilityRole="link"
          hitSlop={8}
          onPress={() => router.replace(mode === "login" ? "/register" : "/login")}
        >
          <Text variant="label" tone="accent">
            {mode === "login" ? t("nav.signUp") : t("nav.signIn")}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
