import { LANGS, LANG_LABELS } from "@civic/core";
import { Check, Globe, X } from "lucide-react-native";
import { useState } from "react";
import { Modal, Pressable, StyleSheet, View } from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { radius } from "@/theme/tokens";

import { Text } from "./Text";

export function LanguageSwitcher() {
  const { lang, setLang, t } = useLang();
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("common.language")}
        onPress={() => setOpen(true)}
        style={({ pressed }) => ({
          height: 40,
          paddingHorizontal: 10,
          borderRadius: 12,
          borderWidth: 1,
          borderColor: colors.line,
          backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
        })}
      >
        <Globe size={16} color={colors.inkSoft} />
        <Text variant="caption" tone="inkSoft" weight="semibold">
          {LANG_LABELS[lang].native}
        </Text>
      </Pressable>

      <Modal transparent animationType="fade" visible={open} onRequestClose={() => setOpen(false)}>
        <View style={{ flex: 1, justifyContent: "center", padding: 24 }}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setOpen(false)}
            accessibilityLabel={t("common.close")}
          />
          <View
            style={{
              borderRadius: radius.card,
              backgroundColor: colors.surface,
              borderWidth: 1,
              borderColor: colors.line,
              padding: 16,
              gap: 4,
            }}
          >
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: 8,
              }}
            >
              <Text variant="h3">{t("common.language")}</Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={t("common.close")}
                onPress={() => setOpen(false)}
                hitSlop={8}
              >
                <X size={18} color={colors.muted} />
              </Pressable>
            </View>

            {LANGS.map((code) => {
              const selected = code === lang;
              return (
                <Pressable
                  key={code}
                  accessibilityRole="button"
                  accessibilityState={{ selected }}
                  onPress={() => {
                    setLang(code);
                    setOpen(false);
                  }}
                  style={({ pressed }) => ({
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 10,
                    paddingVertical: 11,
                    paddingHorizontal: 10,
                    borderRadius: radius.lg,
                    backgroundColor: selected
                      ? colors.brand50
                      : pressed
                        ? colors.surfaceMuted
                        : "transparent",
                  })}
                >
                  <Text style={{ fontSize: 18 }}>{LANG_LABELS[code].flag}</Text>
                  <View style={{ flex: 1 }}>
                    <Text variant="label" lang={code}>
                      {LANG_LABELS[code].native}
                    </Text>
                    <Text variant="caption" tone="muted" lang="en">
                      {LANG_LABELS[code].latin}
                    </Text>
                  </View>
                  {selected ? <Check size={16} color={colors.accent} /> : null}
                </Pressable>
              );
            })}
          </View>
        </View>
      </Modal>
    </>
  );
}
