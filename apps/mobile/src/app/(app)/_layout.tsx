import { Redirect, Stack } from "expo-router";

import { LoadingView } from "@/components/ui/LoadingView";
import { useSession } from "@/providers/SessionProvider";
import { useTheme } from "@/theme/ThemeProvider";

export default function AppLayout() {
  const { colors } = useTheme();
  const { user, isPending } = useSession();

  if (isPending) return <LoadingView />;
  if (!user) return <Redirect href="/login" />;

  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: colors.canvas },
      }}
    >
      <Stack.Screen name="(drawer)" options={{ headerShown: false }} />
      <Stack.Screen name="exam/[mockTestId]" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
