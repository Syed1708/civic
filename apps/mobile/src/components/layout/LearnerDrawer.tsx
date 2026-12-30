import type { DrawerContentComponentProps } from "expo-router/drawer";
import type { TranslationKey } from "@civic/i18n";
import { usePathname } from "expo-router";
import { GraduationCap } from "lucide-react-native";
import { Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LEARNER_NAV } from "@/components/layout/nav-items";
import { Logo } from "@/components/ui/Logo";
import { Text } from "@/components/ui/Text";
import { useLang } from "@/providers/LanguageProvider";
import { useSession } from "@/providers/SessionProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

function initialsOf(value: string) {
  const parts = value.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((part) => part[0] ?? "").join("").toUpperCase();
  return letters || "C";
}

export function LearnerDrawer({ navigation }: DrawerContentComponentProps) {
  const { colors } = useTheme();
  const { t, dir } = useLang();
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const { user } = useSession();

  const go = (route: string) => {
    navigation.navigate(route as never);
    navigation.closeDrawer();
  };

  const role = (user as { role?: string | null } | null)?.role;
  const roleKey: TranslationKey =
    role === "ADMIN" ? "role.admin" : role === "EDITOR" ? "role.editor" : "role.learner";
  const displayName = user?.name || user?.email || "Civic";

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
              onPress={() => go(item.route)}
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
          onPress={() => go("profile")}
          style={({ pressed }) => ({
            flexDirection: dir === "rtl" ? "row-reverse" : "row",
            alignItems: "center",
            gap: 12,
            padding: 10,
            borderRadius: radius.xl,
            borderWidth: 1,
            borderColor: colors.line,
            backgroundColor: pressed ? colors.surfaceStrong : colors.surfaceMuted,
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
            <Text variant="label" tone="accent" weight="bold" style={{ lineHeight: 18 }}>
              {initialsOf(displayName)}
            </Text>
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text variant="label" numberOfLines={1}>
              {displayName}
            </Text>
            <Text variant="caption" tone="muted" numberOfLines={1}>
              {t(roleKey)}
            </Text>
          </View>
        </Pressable>
      </View>
    </View>
  );
}
