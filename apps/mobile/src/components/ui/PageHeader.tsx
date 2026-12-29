import type { ReactNode } from "react";
import { View } from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import { Text } from "./Text";

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  const { colors } = useTheme();
  const { dir } = useLang();
  return (
    <View
      style={{
        borderBottomWidth: 1,
        borderBottomColor: colors.line,
        paddingBottom: 16,
        gap: 12,
      }}
    >
      <View
        style={{
          flexDirection: dir === "rtl" ? "row-reverse" : "row",
          alignItems: "flex-start",
          gap: 12,
        }}
      >
        {icon ? (
          <View
            style={{
              width: 44,
              height: 44,
              borderRadius: radius.xl,
              borderWidth: 1,
              borderColor: colors.brand200,
              backgroundColor: colors.brand50,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            {icon}
          </View>
        ) : null}
        <View style={{ flex: 1 }}>
          <Text variant="h1">{title}</Text>
          {subtitle ? (
            <Text variant="bodySm" tone="muted" style={{ marginTop: 4 }}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      {actions ? (
        <View
          style={{
            flexDirection: dir === "rtl" ? "row-reverse" : "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
          }}
        >
          {actions}
        </View>
      ) : null}
    </View>
  );
}
