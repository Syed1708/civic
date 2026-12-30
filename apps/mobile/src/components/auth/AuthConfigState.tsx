import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLang } from "@/providers/LanguageProvider";

import { AuthShell } from "./AuthShell";

export function AuthLoading({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <AuthShell title={title} subtitle={subtitle}>
      <Card style={{ gap: 12 }}>
        <Skeleton width="35%" height={14} />
        <Skeleton width="100%" height={46} borderRadius={12} />
        <Skeleton width="35%" height={14} />
        <Skeleton width="100%" height={46} borderRadius={12} />
        <Skeleton width="100%" height={48} borderRadius={12} />
      </Card>
    </AuthShell>
  );
}

export function AuthLoadError({ onRetry }: { onRetry: () => void }) {
  const { t } = useLang();
  return (
    <Screen
      contentStyle={{
        width: "100%",
        maxWidth: 520,
        alignSelf: "center",
        justifyContent: "center",
        flexGrow: 1,
      }}
    >
      <EmptyState title={t("errorPage.title")} body={t("errorPage.body")}>
        <Button title={t("errorPage.retry")} fullWidth onPress={onRetry} />
      </EmptyState>
    </Screen>
  );
}
