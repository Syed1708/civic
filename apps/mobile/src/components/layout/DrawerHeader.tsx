import { DrawerActions } from "expo-router/react-navigation";
import { useNavigation, useRouter } from "expo-router";
import { LogOut, Menu } from "lucide-react-native";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/ui/IconButton";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { signOutAndReset } from "@/lib/auth-actions";
import { useLang } from "@/providers/LanguageProvider";
import { useSession } from "@/providers/SessionProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function DrawerHeader() {
  const navigation = useNavigation();
  const router = useRouter();
  const { colors } = useTheme();
  const { t, dir } = useLang();
  const insets = useSafeAreaInsets();
  const { user } = useSession();

  async function handleSignOut() {
    await signOutAndReset();
    router.replace("/login");
  }

  return (
    <View
      style={{
        paddingTop: insets.top,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.line,
      }}
    >
      <View
        style={{
          height: 56,
          paddingHorizontal: 12,
          flexDirection: dir === "rtl" ? "row-reverse" : "row",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <View
          style={{
            flexDirection: dir === "rtl" ? "row-reverse" : "row",
            alignItems: "center",
            gap: 8,
            flexShrink: 1,
          }}
        >
          <IconButton
            accessibilityLabel={t("common.menu")}
            onPress={() => navigation.dispatch(DrawerActions.openDrawer())}
            icon={<Menu size={18} color={colors.inkSoft} />}
          />
          <Logo compact />
        </View>

        <View
          style={{
            flexDirection: dir === "rtl" ? "row-reverse" : "row",
            alignItems: "center",
            gap: 8,
          }}
        >
          <ThemeToggle />
          <LanguageSwitcher />
          {user ? (
            <IconButton
              accessibilityLabel={t("nav.signOut")}
              onPress={() => void handleSignOut()}
              icon={<LogOut size={18} color={colors.inkSoft} />}
            />
          ) : null}
        </View>
      </View>
    </View>
  );
}
