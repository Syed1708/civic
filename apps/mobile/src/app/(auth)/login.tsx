import { useLocalSearchParams } from "expo-router";

import { AuthLoadError, AuthLoading } from "@/components/auth/AuthConfigState";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { useMobileConfig } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";

export default function LoginScreen() {
  const { t } = useLang();
  const params = useLocalSearchParams<{ error?: string; verified?: string }>();
  const errorParam = typeof params.error === "string" ? params.error : undefined;
  const verifiedParam = typeof params.verified === "string" ? params.verified : undefined;

  const bannerError =
    errorParam === "account_not_linked"
      ? t("auth.googleAccountExists")
      : errorParam === "INVALID_TOKEN" || errorParam === "TOKEN_EXPIRED"
        ? t("auth.verifyLinkInvalid")
        : errorParam
          ? t("auth.googleFailed")
          : null;
  const bannerSuccess =
    verifiedParam === "1" && !errorParam ? t("auth.emailVerifiedSuccess") : null;

  const { data: config, isPending, isError, refetch } = useMobileConfig();

  if (isPending) {
    return <AuthLoading title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")} />;
  }
  if (isError || !config) {
    return <AuthLoadError onRetry={() => void refetch()} />;
  }

  return (
    <AuthShell title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")}>
      <AuthForm
        mode="login"
        config={config}
        bannerError={bannerError}
        bannerSuccess={bannerSuccess}
      />
    </AuthShell>
  );
}
