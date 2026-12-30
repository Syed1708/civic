import type { Lang } from "@civic/core";
import * as Speech from "expo-speech";
import { Square, Volume2 } from "lucide-react-native";
import { useEffect, useState } from "react";

import { IconButton } from "@/components/ui/IconButton";
import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";

const SPEECH_LOCALES: Record<Lang, string> = {
  fr: "fr-FR",
  bn: "bn-BD",
  en: "en-GB",
  ar: "ar-SA",
  ps: "ps-AF",
};

export function SpeakButton({ text, lang }: { text: string; lang: Lang }) {
  const { colors } = useTheme();
  const { t } = useLang();
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    return () => {
      void Speech.stop();
    };
  }, []);

  if (!text.trim()) return null;

  function toggle() {
    if (speaking) {
      void Speech.stop();
      setSpeaking(false);
      return;
    }
    void Speech.stop();
    setSpeaking(true);
    Speech.speak(text, {
      language: SPEECH_LOCALES[lang],
      rate: 0.95,
      onDone: () => setSpeaking(false),
      onStopped: () => setSpeaking(false),
      onError: () => setSpeaking(false),
    });
  }

  return (
    <IconButton
      accessibilityLabel={speaking ? t("audio.stop") : t("audio.listen")}
      onPress={toggle}
      icon={
        speaking ? (
          <Square size={13} color={colors.accent} fill={colors.accent} />
        ) : (
          <Volume2 size={16} color={colors.accent} />
        )
      }
      style={{ width: 36, height: 36 }}
    />
  );
}
