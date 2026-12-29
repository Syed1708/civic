import type { ReactNode } from "react";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import { Text } from "./Text";

type Tone = "neutral" | "brand" | "ok" | "bad";

export function Badge({
  children,
  tone = "neutral",
  icon,
  style,
}: {
  children: ReactNode;
  tone?: Tone;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { dir } = useLang();

  const palette: Record<Tone, { bg: string; border: string; text: string }> = {
    neutral: { bg: colors.surfaceStrong, border: colors.line, text: colors.inkSoft },
    brand: { bg: colors.brand50, border: colors.brand200, text: colors.accent },
    ok: { bg: colors.ok50, border: colors.ok200, text: colors.ok700 },
    bad: { bg: colors.bad50, border: colors.bad200, text: colors.bad700 },
  };
  const c = palette[tone];

  return (
    <View
      style={[
        {
          flexDirection: dir === "rtl" ? "row-reverse" : "row",
          alignItems: "center",
          gap: 4,
          alignSelf: "flex-start",
          paddingHorizontal: 9,
          paddingVertical: 3,
          borderRadius: radius.pill,
          borderWidth: 1,
          backgroundColor: c.bg,
          borderColor: c.border,
        },
        style,
      ]}
    >
      {icon}
      <Text variant="caption" style={{ color: c.text }} numberOfLines={1}>
        {children}
      </Text>
    </View>
  );
}
