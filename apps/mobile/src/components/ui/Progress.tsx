import { percent } from "@civic/core";
import { View, type StyleProp, type ViewStyle } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export function Progress({
  value,
  max = 100,
  tone = "brand",
  style,
}: {
  value: number;
  max?: number;
  tone?: "brand" | "ok" | "bad";
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const pct = Math.min(100, Math.max(0, percent(value, max)));
  const fill =
    tone === "ok" ? colors.ok600 : tone === "bad" ? colors.bad600 : colors.primary;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={[
        {
          height: 8,
          width: "100%",
          borderRadius: radius.pill,
          backgroundColor: colors.surfaceStrong,
          overflow: "hidden",
        },
        style,
      ]}
    >
      <View
        style={{
          height: "100%",
          width: `${pct}%`,
          borderRadius: radius.pill,
          backgroundColor: fill,
        }}
      />
    </View>
  );
}
