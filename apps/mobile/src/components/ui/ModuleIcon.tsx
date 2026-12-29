import {
  BookOpen,
  Home,
  Landmark,
  Scale,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react-native";
import { View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";
import { mixHex } from "@/theme/color";
import { radius } from "@/theme/tokens";

const ICONS: Record<string, LucideIcon> = {
  Scale,
  Landmark,
  ShieldCheck,
  BookOpen,
  Home,
};

export function ModuleIcon({
  icon,
  color,
  size = "md",
}: {
  icon: string | null;
  color: string | null;
  size?: "sm" | "md";
}) {
  const { colors, isDark } = useTheme();
  const Icon = (icon ? ICONS[icon] : undefined) ?? BookOpen;
  const dimension = size === "sm" ? 32 : 40;
  const iconSize = size === "sm" ? 16 : 20;
  const moduleColor = color ?? colors.primary;

  const borderColor = mixHex(moduleColor, colors.surface, isDark ? 0.3 : 0.22);
  const backgroundColor = mixHex(moduleColor, colors.surface, isDark ? 0.22 : 0.12);
  const iconColor = isDark
    ? mixHex(moduleColor, "#FFFFFF", 0.52)
    : mixHex(moduleColor, colors.ink, 0.82);

  return (
    <View
      style={{
        width: dimension,
        height: dimension,
        borderRadius: radius.lg,
        borderWidth: 1,
        borderColor,
        backgroundColor,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon size={iconSize} color={iconColor} />
    </View>
  );
}
