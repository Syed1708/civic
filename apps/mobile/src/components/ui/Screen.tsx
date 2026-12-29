import type { ReactElement, ReactNode } from "react";
import {
  ScrollView,
  type RefreshControlProps,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

export function Screen({
  children,
  contentStyle,
  refreshControl,
}: {
  children: ReactNode;
  contentStyle?: StyleProp<ViewStyle>;
  refreshControl?: ReactElement<RefreshControlProps>;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={[
        { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 40, gap: 16 },
        contentStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={refreshControl}
    >
      {children}
    </ScrollView>
  );
}
