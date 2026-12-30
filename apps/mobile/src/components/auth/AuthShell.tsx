import type { ReactNode } from "react";
import { KeyboardAvoidingView, Platform, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Logo } from "@/components/ui/Logo";
import { Screen } from "@/components/ui/Screen";
import { Text } from "@/components/ui/Text";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  const { dir } = useLang();
  const insets = useSafeAreaInsets();
  const rowDir = dir === "rtl" ? "row-reverse" : "row";

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Screen
        contentStyle={{
          width: "100%",
          maxWidth: 520,
          alignSelf: "center",
          paddingTop: insets.top + 28,
          paddingBottom: Math.max(48, insets.bottom + 32),
        }}
      >
        <View
          style={{
            flexDirection: rowDir,
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
          }}
        >
          <Logo />
          <View style={{ flexDirection: rowDir, alignItems: "center", gap: 8 }}>
            <ThemeToggle />
            <LanguageSwitcher />
          </View>
        </View>

        <View style={{ gap: 6 }}>
          <Text variant="h1" style={{ fontSize: 30, lineHeight: 36 }}>
            {title}
          </Text>
          {subtitle ? (
            <Text variant="bodySm" tone="muted">
              {subtitle}
            </Text>
          ) : null}
        </View>

        {children}
      </Screen>
    </KeyboardAvoidingView>
  );
}
