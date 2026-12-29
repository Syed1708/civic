import { useRouter } from "expo-router";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { Logo } from "@/components/ui/Logo";
import { useLang } from "@/providers/LanguageProvider";

export default function LoginPlaceholder() {
  const { t } = useLang();
  const router = useRouter();
  return (
    <Screen>
      <Logo />
      <PageHeader title={t("auth.loginTitle")} subtitle={t("auth.loginSubtitle")} />
      <Card style={{ gap: 12 }}>
        <Text variant="bodySm" tone="muted">
          {t("common.loading")}
        </Text>
        <Button title={t("nav.dashboard")} variant="outline" onPress={() => router.replace("/dashboard")} />
      </Card>
    </Screen>
  );
}
