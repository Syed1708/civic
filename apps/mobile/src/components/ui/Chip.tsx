import type { ReactNode } from "react";
import { Pressable, type StyleProp, type ViewStyle } from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import { Text } from "./Text";

export function Chip({
  label,
  selected = false,
  onPress,
  icon,
  disabled = false,
  style,
}: {
  label: string;
  selected?: boolean;
  onPress?: () => void;
  icon?: ReactNode;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { dir } = useLang();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected, disabled }}
      disabled={disabled || !onPress}
      onPress={onPress}
      style={({ pressed }) => [
        {
          height: 38,
          paddingHorizontal: 12,
          borderRadius: radius.pill,
          borderWidth: 1,
          backgroundColor: selected ? colors.brand50 : colors.surface,
          borderColor: selected ? colors.accent : colors.line,
          flexDirection: dir === "rtl" ? "row-reverse" : "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          opacity: disabled ? 0.5 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {icon}
      <Text variant="label" tone={selected ? "accent" : "inkSoft"} weight={selected ? "semibold" : "medium"}>
        {label}
      </Text>
    </Pressable>
  );
}
