import { Moon, Sun } from "lucide-react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

import { IconButton } from "./IconButton";

export function ThemeToggle() {
  const { isDark, colors, toggle } = useTheme();
  const { t } = useLang();
  return (
    <IconButton
      accessibilityLabel={t("settings.darkMode")}
      onPress={toggle}
      icon={
        isDark ? (
          <Sun size={18} color={colors.inkSoft} />
        ) : (
          <Moon size={18} color={colors.inkSoft} />
        )
      }
    />
  );
}
