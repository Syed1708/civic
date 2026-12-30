import type { ReactNode } from "react";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export type AuthNoticeTone = "success" | "error" | "warning" | "info";

export function AuthNotice({
  tone,
  children,
}: {
  tone: AuthNoticeTone;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const palette = {
    success: { bg: colors.ok50, border: colors.ok200, text: colors.ok900 },
    error: { bg: colors.bad50, border: colors.bad200, text: colors.bad800 },
    warning: { bg: colors.warn50, border: colors.warn200, text: colors.warn800 },
    info: { bg: colors.surfaceMuted, border: colors.line, text: colors.inkSoft },
  }[tone];

  return (
    <View
      accessibilityRole="alert"
      style={{
        backgroundColor: palette.bg,
        borderColor: palette.border,
        borderWidth: 1,
        borderRadius: radius.lg,
        paddingHorizontal: 12,
        paddingVertical: 10,
      }}
    >
      <Text variant="bodySm" style={{ color: palette.text }}>
        {children}
      </Text>
    </View>
  );
}
