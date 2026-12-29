import type { ReactNode } from "react";
import { View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import { Card } from "./Card";
import { Text } from "./Text";

export function EmptyState({
  icon,
  title,
  body,
  children,
}: {
  icon?: ReactNode;
  title: string;
  body?: string;
  children?: ReactNode;
}) {
  const { colors } = useTheme();
  return (
    <Card style={{ alignItems: "center", paddingVertical: 28, paddingHorizontal: 20 }}>
      {icon ? (
        <View
          style={{
            width: 56,
            height: 56,
            borderRadius: radius.pill,
            backgroundColor: colors.brand50,
            alignItems: "center",
            justifyContent: "center",
            marginBottom: 14,
          }}
        >
          {icon}
        </View>
      ) : null}
      <Text variant="h2" align="center">
        {title}
      </Text>
      {body ? (
        <Text variant="bodySm" tone="muted" align="center" style={{ marginTop: 6, maxWidth: 360 }}>
          {body}
        </Text>
      ) : null}
      {children ? <View style={{ marginTop: 16, alignSelf: "stretch", gap: 10 }}>{children}</View> : null}
    </Card>
  );
}
