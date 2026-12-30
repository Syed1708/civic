import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import { AuthNotice } from "@/components/auth/AuthNotice";
import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Text } from "@/components/ui/Text";
import { TextLink } from "@/components/ui/TextLink";
import { authClient } from "@/lib/auth-client";
import { useLang } from "@/providers/LanguageProvider";

export default function ResetPasswordScreen() {
  const { t } = useLang();
  const router = useRouter();
  const params = useLocalSearchParams<{ token?: string; error?: string }>();
  const token = typeof params.token === "string" ? params.token : null;
  const queryError = typeof params.error === "string" ? params.error : null;
  const invalidToken = !token || Boolean(queryError);

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function handleSubmit() {
    if (!token || busy) return;
    setError(null);
    if (password.length < 8) {
      setError(t("auth.passwordTooShort"));
      return;
    }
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
    <AuthShell
      title={t("auth.resetTitle")}
      subtitle={!invalidToken && !done ? t("auth.resetSubtitle") : undefined}
    >
      {invalidToken ? (
        <>
          <AuthNotice tone="error">{t("auth.resetInvalidToken")}</AuthNotice>
          <Button
            title={t("auth.forgotCta")}
            size="lg"
            fullWidth
            onPress={() => router.replace("/forgot-password")}
          />
        </>
      ) : done ? (
        <>
          <AuthNotice tone="success">{t("auth.resetSuccess")}</AuthNotice>
          <Button
            title={t("auth.backToLogin")}
            size="lg"
            fullWidth
            onPress={() => router.replace("/login")}
          />
        </>
      ) : (
        <View style={{ gap: 16 }}>
          <View style={{ gap: 6 }}>
            <Input
              label={t("auth.newPassword")}
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="new-password"
              textContentType="newPassword"
            />
            <Text variant="caption" tone="muted">
              {t("auth.passwordHint")}
            </Text>
          </View>
          <Input
            label={t("auth.confirmPassword")}
            value={confirm}
            onChangeText={setConfirm}
            secureTextEntry
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="new-password"
            textContentType="newPassword"
            returnKeyType="done"
            onSubmitEditing={() => void handleSubmit()}
          />
          {error ? <AuthNotice tone="error">{error}</AuthNotice> : null}
          <Button
            title={t("auth.resetCta")}
            size="lg"
            fullWidth
            loading={busy}
            disabled={busy}
            onPress={() => void handleSubmit()}
          />
        </View>
      )}

      <TextLink label={t("auth.backToLogin")} onPress={() => router.replace("/login")} />
    </AuthShell>
  );
}
