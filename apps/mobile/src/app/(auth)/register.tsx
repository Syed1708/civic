import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { Logo } from "@/components/ui/Logo";
import { useLang } from "@/providers/LanguageProvider";

export default function RegisterPlaceholder() {
  const { t } = useLang();
  return (
    <Screen>
      <Logo />
      <PageHeader title={t("auth.registerTitle")} subtitle={t("auth.registerSubtitle")} />
      <Card>
        <Text variant="bodySm" tone="muted">
          {t("common.loading")}
        </Text>
      </Card>
    </Screen>
  );
}
