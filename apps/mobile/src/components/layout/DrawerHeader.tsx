import { DrawerActions } from "expo-router/react-navigation";
import { Menu } from "lucide-react-native";
import { useNavigation } from "expo-router";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { IconButton } from "@/components/ui/IconButton";
import { LanguageSwitcher } from "@/components/ui/LanguageSwitcher";
import { Logo } from "@/components/ui/Logo";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

export function DrawerHeader() {
  const navigation = useNavigation();
  const { colors } = useTheme();
  const { t, dir } = useLang();
  const insets = useSafeAreaInsets();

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
        </View>
      </View>
    </View>
  );
}
