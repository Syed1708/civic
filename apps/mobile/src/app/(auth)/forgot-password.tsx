import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { useLang } from "@/providers/LanguageProvider";

export default function ForgotPasswordPlaceholder() {
  const { t } = useLang();
  return (
    <Screen>
      <PageHeader title={t("auth.forgotTitle")} subtitle={t("auth.forgotSubtitle")} />
      <Card>
        <Text variant="bodySm" tone="muted">
          {t("common.loading")}
        </Text>
      </Card>
    </Screen>
  );
}
