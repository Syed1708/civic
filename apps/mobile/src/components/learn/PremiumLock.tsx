import { useRouter } from "expo-router";
import { Crown, Lock } from "lucide-react-native";
import { View } from "react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { formatPremiumPrice } from "@/lib/format";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export function PremiumLock({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { t, lang } = useLang();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Card style={{ alignItems: "center", paddingVertical: 34, paddingHorizontal: 20, gap: 8 }}>
      <View
        style={{
          width: 56,
          height: 56,
          borderRadius: radius.xl,
          backgroundColor: colors.brand50,
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 6,
        }}
      >
        <Lock size={24} color={colors.accent} />
      </View>
      <Text variant="h2" align="center">
        {title ?? t("premium.lockedTitle")}
      </Text>
      <Text variant="bodySm" tone="muted" align="center">
        {description ?? t("premium.lockedBody")}
      </Text>
      <Button
        title={t("premium.cta")}
        icon={<Crown size={16} color="#FFFFFF" />}
        onPress={() => router.push("/premium")}
        style={{ marginTop: 10 }}
      />
      <Text variant="caption" tone="muted" align="center">
        {t("premium.priceInline", { price: formatPremiumPrice(lang) })}
      </Text>
    </Card>
  );
}
