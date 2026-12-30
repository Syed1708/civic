import type { Lang, Localized } from "@civic/core";
import { View } from "react-native";

import { Text } from "@/components/ui/Text";
import { useTheme } from "@/theme/ThemeProvider";

export function Bilingual({
  text,
  lang,
  showFrench,
  showTranslation,
  size = "md",
}: {
  text: Localized;
  lang: Lang;
  showFrench: boolean;
  showTranslation: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const { colors } = useTheme();
  const translation = lang !== "fr" ? text[lang] : null;
  const hasTranslation = Boolean(translation && translation.trim());

  const primarySize = size === "sm" ? 14 : size === "lg" ? 19 : 15;
  const secondarySize = size === "sm" ? 12 : size === "lg" ? 14 : 13;

  if (!hasTranslation || !showTranslation) {
    return (
      <Text
        lang="fr"
        variant="body"
        weight="semibold"
        style={{ fontSize: primarySize, lineHeight: primarySize + 6, color: colors.ink }}
      >
        {text.fr}
      </Text>
    );
  }

  if (!showFrench) {
    return (
      <Text
        lang={lang}
        variant="body"
        weight="medium"
        style={{ fontSize: primarySize, lineHeight: primarySize + 6, color: colors.ink }}
      >
        {translation}
      </Text>
    );
  }

  return (
    <View style={{ gap: 4 }}>
      <Text
        lang="fr"
        variant="body"
        weight="semibold"
        style={{ fontSize: primarySize, lineHeight: primarySize + 6, color: colors.ink }}
      >
        {text.fr}
      </Text>
      <Text
        lang={lang}
        variant="bodySm"
        style={{ fontSize: secondarySize, lineHeight: secondarySize + 5, color: colors.inkSoft }}
      >
        {translation}
      </Text>
    </View>
  );
}
