import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type PressableProps,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import { Text } from "./Text";

type Variant = "primary" | "secondary" | "ghost" | "outline" | "danger";
type Size = "sm" | "md" | "lg";

export interface ButtonProps extends Omit<PressableProps, "children" | "style"> {
  title?: string;
  children?: ReactNode;
  variant?: Variant;
  size?: Size;
  icon?: ReactNode;
  rightIcon?: ReactNode;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: TextStyle;
}

const SIZES: Record<Size, { height: number; paddingH: number; textSize: number; radius: number }> = {
  sm: { height: 36, paddingH: 12, textSize: 13, radius: 10 },
  md: { height: 44, paddingH: 16, textSize: 14, radius: radius.lg },
  lg: { height: 48, paddingH: 20, textSize: 15, radius: radius.lg },
};

export function Button({
  title,
  children,
  variant = "primary",
  size = "md",
  icon,
  rightIcon,
  loading = false,
  fullWidth = false,
  disabled,
  style,
  textStyle,
  ...rest
}: ButtonProps) {
  const { colors } = useTheme();
  const { dir } = useLang();
  const isDisabled = Boolean(disabled) || loading;
  const dims = SIZES[size];

  const palette: Record<Variant, { bg: string; border: string; text: string }> = {
    primary: { bg: colors.primary, border: colors.primary, text: "#FFFFFF" },
    secondary: { bg: colors.brand50, border: colors.brand200, text: colors.accent },
    ghost: { bg: "transparent", border: "transparent", text: colors.inkSoft },
    outline: { bg: colors.surface, border: colors.line, text: colors.ink },
    danger: { bg: colors.bad600, border: colors.bad600, text: "#FFFFFF" },
  };
  const tone = palette[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      disabled={isDisabled}
      {...rest}
      style={({ pressed }) => [
        styles.base,
        {
          height: dims.height,
          paddingHorizontal: dims.paddingH,
          borderRadius: dims.radius,
          backgroundColor: tone.bg,
          borderColor: tone.border,
          flexDirection: dir === "rtl" ? "row-reverse" : "row",
          alignSelf: fullWidth ? "stretch" : "flex-start",
          opacity: isDisabled ? 0.55 : pressed ? 0.82 : 1,
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={tone.text} />
      ) : icon ? (
        icon
      ) : null}
      {children ?? (
        <Text
          variant="label"
          align="center"
          style={[{ color: tone.text, fontSize: dims.textSize }, textStyle]}
          numberOfLines={2}
        >
          {title}
        </Text>
      )}
      {rightIcon ?? null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderWidth: 1,
  },
});
