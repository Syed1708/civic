import { ActivityIndicator, View } from "react-native";

import { useTheme } from "@/theme/ThemeProvider";

export function LoadingView() {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: colors.canvas,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <ActivityIndicator size="large" color={colors.primary} />
    </View>
  );
}
