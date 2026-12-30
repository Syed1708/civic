import type { ReactNode } from "react";
import { Pressable, View } from "react-native";

import { Card } from "@/components/ui/Card";
import { Text } from "@/components/ui/Text";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function StatCard({
  icon,
  label,
  value,
  hint,
  onPress,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  hint?: string;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const { dir } = useLang();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  const inner = (
    <Card style={{ flex: 1, gap: 4, padding: 14 }}>
      <View style={{ flexDirection: rowDir, alignItems: "center", gap: 6 }}>
        {icon}
        <Text variant="eyebrow" tone="muted" style={{ flex: 1 }}>
          {label}
        </Text>
      </View>
      <Text variant="number" style={{ fontSize: 26, lineHeight: 30, color: colors.ink }}>
        {value}
      </Text>
      {hint ? (
        <Text variant="caption" tone="muted">
          {hint}
        </Text>
      ) : null}
    </Card>
  );

  if (!onPress) {
    return <View style={{ flex: 1, minWidth: 140 }}>{inner}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => ({ flex: 1, minWidth: 140, opacity: pressed ? 0.85 : 1 })}
    >
      {inner}
    </Pressable>
  );
}
