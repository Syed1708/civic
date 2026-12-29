import { Stack } from "expo-router";

import { useTheme } from "@/theme/ThemeProvider";

export default function AppLayout() {
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
    </Stack>
  );
}
