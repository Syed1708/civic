import { ChevronLeft } from "lucide-react-native";
import type { ReactNode } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/ui/IconButton";
import { Text } from "@/components/ui/Text";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function DetailHeader({
  title,
  subtitle,
  onBack,
  right,
}: {
  title: string;
  subtitle?: string;
  onBack: () => void;
  right?: ReactNode;
}) {
  const { colors } = useTheme();
  const { t, dir } = useLang();
  const insets = useSafeAreaInsets();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  return (
    <View
      style={{
        paddingTop: insets.top,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.line,
      }}
    >
      <View
        style={{
          height: 56,
          paddingHorizontal: 10,
          flexDirection: rowDir,
          alignItems: "center",
          gap: 6,
        }}
      >
        <IconButton
          accessibilityLabel={t("common.back")}
          onPress={onBack}
          icon={
            <View style={dir === "rtl" ? { transform: [{ rotate: "180deg" }] } : undefined}>
              <ChevronLeft size={20} color={colors.inkSoft} />
            </View>
          }
        />
        <View style={{ flex: 1, minWidth: 0, paddingHorizontal: 4 }}>
          {subtitle ? (
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
          <Text variant="h3" numberOfLines={1}>
            {title}
          </Text>
        </View>
        {right ?? null}
      </View>
    </View>
  );
}
