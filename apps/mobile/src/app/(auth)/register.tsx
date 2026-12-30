import { useRouter } from "expo-router";

import { AuthBlockedCard } from "@/components/auth/AuthBlockedCard";
import { AuthLoadError, AuthLoading } from "@/components/auth/AuthConfigState";
import { AuthForm } from "@/components/auth/AuthForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { useMobileConfig } from "@/lib/queries";
import { useLang } from "@/providers/LanguageProvider";

export default function RegisterScreen() {
  const { t } = useLang();
  const router = useRouter();
  const { data: config, isPending, isError, refetch } = useMobileConfig();

  if (isPending) {
    return <AuthLoading title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")} />;
  }
  if (isError || !config) {
    return <AuthLoadError onRetry={() => void refetch()} />;
  }

  if (config.maintenanceMode) {
    return (
      <AuthShell title={t("maintenance.title")}>
        <AuthBlockedCard
          body={config.maintenanceMessage?.trim() || t("maintenance.message")}
          actionLabel={t("nav.signIn")}
          onAction={() => router.replace("/login")}
        />
      </AuthShell>
    );
  }

  if (!config.registrationEnabled) {
    return (
      <AuthShell title={t("auth.registrationClosedTitle")}>
        <AuthBlockedCard
          body={t("auth.registrationClosedBody")}
          actionLabel={t("nav.signIn")}
          onAction={() => router.replace("/login")}
        />
      </AuthShell>
    );
  }

  return (
    <AuthShell title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")}>
      <AuthForm mode="register" config={config} />
    </AuthShell>
  );
}
