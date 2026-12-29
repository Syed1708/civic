import type { DrawerContentComponentProps } from "expo-router/drawer";
import { GraduationCap, LogIn } from "lucide-react-native";
import { Href, usePathname, useRouter } from "expo-router";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LEARNER_NAV } from "@/components/layout/nav-items";
import { Logo } from "@/components/ui/Logo";
import { Text } from "@/components/ui/Text";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

export function LearnerDrawer({ navigation }: DrawerContentComponentProps) {
  const { colors } = useTheme();
  const { t, dir } = useLang();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const router = useRouter();

  const go = (href: string) => {
    navigation.closeDrawer();
    router.push(href as Href);
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.surface }}>
      <View style={{ paddingTop: insets.top }}>
        <View
          style={{
            height: 60,
            paddingHorizontal: 20,
            flexDirection: dir === "rtl" ? "row-reverse" : "row",
            alignItems: "center",
            justifyContent: "space-between",
            borderBottomWidth: 1,
            borderBottomColor: colors.line,
          }}
        >
          <Logo />
        </View>
        <View
          style={{
            paddingHorizontal: 20,
            paddingTop: 16,
            paddingBottom: 6,
            flexDirection: dir === "rtl" ? "row-reverse" : "row",
            alignItems: "center",
            gap: 6,
          }}
        >
          <GraduationCap size={14} color={colors.accent} />
          <Text variant="eyebrow" tone="muted">
            {t("learner.area")}
          </Text>
        </View>
      </View>

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingHorizontal: 12, paddingBottom: 12, gap: 2 }}
        showsVerticalScrollIndicator={false}
      >
        {LEARNER_NAV.map((item) => {
          const active = pathname === item.href;
          const Icon = item.icon;
          return (
            <Pressable
              key={item.href}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => go(item.href)}
              style={({ pressed }) => ({
                flexDirection: dir === "rtl" ? "row-reverse" : "row",
                alignItems: "center",
                gap: 12,
                paddingHorizontal: 12,
                paddingVertical: 11,
                borderRadius: radius.lg,
                backgroundColor: active
                  ? colors.brand50
                  : pressed
                    ? colors.surfaceMuted
                    : "transparent",
              })}
            >
              <Icon
                size={18}
                color={active ? colors.accent : colors.muted}
                strokeWidth={active ? 2 : 1.75}
              />
              <Text
                variant="label"
                tone={active ? "accent" : "inkSoft"}
                weight={active ? "semibold" : "medium"}
                style={{ flex: 1 }}
              >
                {t(item.labelKey)}
              </Text>
              {active ? (
                <View
                  style={{
                    position: "absolute",
                    top: 10,
                    bottom: 10,
                    [dir === "rtl" ? "right" : "left"]: 0,
                    width: 3,
                    borderRadius: 2,
                    backgroundColor: colors.primary,
                  }}
                />
              ) : null}
            </Pressable>
          );
        })}
      </ScrollView>

      <View
        style={{
          borderTopWidth: 1,
          borderTopColor: colors.line,
          padding: 12,
          paddingBottom: Math.max(12, insets.bottom),
        }}
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => go("/login")}
          style={({ pressed }) => ({
            flexDirection: dir === "rtl" ? "row-reverse" : "row",
            alignItems: "center",
            gap: 12,
            padding: 10,
            borderRadius: radius.xl,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: pressed ? colors.surfaceMuted : colors.surfaceMuted,
          })}
        >
          <View
            style={{
              width: 36,
              height: 36,
              borderRadius: radius.pill,
              backgroundColor: colors.brand100,
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <LogIn size={16} color={colors.accent} />
          </View>
          <View style={{ flex: 1 }}>
            <Text variant="label">{t("nav.signIn")}</Text>
            <Text variant="caption" tone="muted">
              {t("auth.loginSubtitle")}
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
