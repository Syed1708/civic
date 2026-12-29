import type { TranslationKey } from "@civic/i18n";
import type { LucideIcon } from "lucide-react-native";

import { Card } from "@/components/ui/Card";
import { PageHeader } from "@/components/ui/PageHeader";
import { Screen } from "@/components/ui/Screen";
import { Skeleton } from "@/components/ui/Skeleton";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function PlaceholderScreen({
  titleKey,
  icon,
}: {
  titleKey: TranslationKey;
  icon: LucideIcon;
}) {
  const { t } = useLang();
  const { colors } = useTheme();
  const Icon = icon;

  return (
    <Screen>
      <PageHeader
        icon={<Icon size={20} color={colors.accent} />}
        title={t(titleKey)}
      />
      <Card style={{ gap: 12 }}>
        <Skeleton width="55%" height={18} />
        <Skeleton width="90%" height={12} />
        <Skeleton width="75%" height={12} />
        <Skeleton width="100%" height={72} borderRadius={14} />
      </Card>
    </Screen>
  );
}
