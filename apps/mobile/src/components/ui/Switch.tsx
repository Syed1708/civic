import { Switch as RNSwitch, View } from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

import { Text } from "./Text";

export function Switch({
  label,
  description,
  checked,
  onCheckedChange,
  disabled = false,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const { dir } = useLang();
  return (
    <View
      style={{
        flexDirection: dir === "rtl" ? "row-reverse" : "row",
        alignItems: "center",
        justifyContent: "space-between",
        gap: 16,
        paddingVertical: 10,
        opacity: disabled ? 0.6 : 1,
      }}
    >
      <View style={{ flex: 1, alignItems: dir === "rtl" ? "flex-end" : "flex-start" }}>
        <Text variant="label">{label}</Text>
        {description ? (
          <Text variant="caption" tone="muted" style={{ marginTop: 2 }}>
            {description}
          </Text>
        ) : null}
      </View>
      <RNSwitch
        accessibilityLabel={label}
        value={checked}
        onValueChange={onCheckedChange}
        disabled={disabled}
        trackColor={{ false: colors.surfaceStrong, true: colors.primary }}
        thumbColor="#FFFFFF"
        ios_backgroundColor={colors.surfaceStrong}
      />
    </View>
  );
}
