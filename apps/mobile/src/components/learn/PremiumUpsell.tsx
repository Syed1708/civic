import { useRouter } from "expo-router";
import { Crown } from "lucide-react-native";

import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function PremiumUpsell() {
  const { t, dir } = useLang();
  const { colors } = useTheme();
  const router = useRouter();

  return (
    <Card
      padded={false}
      style={{
        flexDirection: dir === "rtl" ? "row-reverse" : "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 12,
        padding: 14,
        borderColor: colors.brand200,
        backgroundColor: colors.brand50,
      }}
    >
      <Text variant="bodySm" weight="semibold" style={{ flex: 1 }}>
        {t("premium.upsellShort")}
      </Text>
      <Button
        title={t("premium.cta")}
        size="sm"
        icon={<Crown size={14} color="#FFFFFF" />}
        onPress={() => router.push("/premium")}
      />
    </Card>
  );
}
