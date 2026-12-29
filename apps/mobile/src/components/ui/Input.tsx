import { forwardRef, useState, type ComponentRef, type Ref } from "react";
import {
  StyleSheet,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type ViewStyle,
} from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { fontFamilyFor, radius } from "@/theme/tokens";

import { Text } from "./Text";

export interface InputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  containerStyle?: StyleProp<ViewStyle>;
}

export const Input = forwardRef(function Input(
  { label, error, containerStyle, style, onFocus, onBlur, ...rest }: InputProps,
  ref: Ref<ComponentRef<typeof TextInput>>,
) {
  const { colors } = useTheme();
  const { lang, dir } = useLang();
  const [focused, setFocused] = useState(false);

  return (
    <View style={containerStyle}>
      {label ? (
        <Text variant="label" tone="inkSoft" style={{ marginBottom: 6 }}>
          {label}
        </Text>
      ) : null}
      <TextInput
        ref={ref}
        placeholderTextColor={colors.muted}
        {...rest}
        onFocus={(event) => {
          setFocused(true);
          onFocus?.(event);
        }}
        onBlur={(event) => {
          setFocused(false);
          onBlur?.(event);
        }}
        style={[
          styles.input,
          {
            backgroundColor: colors.surface,
            borderColor: error ? colors.bad500 : focused ? colors.accent : colors.fieldBorder,
            color: rest.editable === false ? colors.muted : colors.ink,
            fontFamily: fontFamilyFor(lang, "sans", "regular"),
            textAlign: dir === "rtl" ? "right" : "left",
            writingDirection: dir === "rtl" ? "rtl" : "ltr",
          },
          style,
        ]}
      />
      {error ? (
        <Text variant="caption" tone="bad700" style={{ marginTop: 6 }}>
          {error}
        </Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  input: {
    minHeight: 46,
    borderRadius: radius.lg,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
});
