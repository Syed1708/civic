import { isRtl, type Lang } from "@civic/core";
import { Text as RNText, type TextProps, type TextStyle } from "react-native";

import { useLang } from "@/providers/LanguageProvider";
import { useTheme } from "@/theme/ThemeProvider";
import { fontFamilyFor, type FontKind, type FontWeight } from "@/theme/tokens";
import type { ColorPalette } from "@/theme/tokens";

export type TextVariant =
  | "display"
  | "h1"
  | "h2"
  | "h3"
  | "number"
  | "body"
  | "bodySm"
  | "caption"
  | "label"
  | "eyebrow";

interface VariantSpec {
  size: number;
  lineHeight: number;
  weight: FontWeight;
  kind: FontKind;
  uppercase?: boolean;
  letterSpacing?: number;
  tabular?: boolean;
}

const VARIANTS: Record<TextVariant, VariantSpec> = {
  display: { size: 32, lineHeight: 38, weight: "semibold", kind: "display" },
  h1: { size: 26, lineHeight: 32, weight: "semibold", kind: "display" },
  h2: { size: 20, lineHeight: 26, weight: "semibold", kind: "display" },
  h3: { size: 16, lineHeight: 22, weight: "bold", kind: "sans" },
  number: { size: 30, lineHeight: 34, weight: "semibold", kind: "display", tabular: true },
  body: { size: 15, lineHeight: 22, weight: "regular", kind: "sans" },
  bodySm: { size: 13, lineHeight: 19, weight: "regular", kind: "sans" },
  caption: { size: 11, lineHeight: 16, weight: "medium", kind: "sans" },
  label: { size: 13, lineHeight: 18, weight: "semibold", kind: "sans" },
  eyebrow: {
    size: 11,
    lineHeight: 15,
    weight: "semibold",
    kind: "sans",
    uppercase: true,
    letterSpacing: 1.2,
  },
};

export interface AppTextProps extends TextProps {
  variant?: TextVariant;
  lang?: Lang;
  tone?: keyof ColorPalette;
  weight?: FontWeight;
  align?: TextStyle["textAlign"];
}

export function Text({
  variant = "body",
  lang,
  tone = "ink",
  weight,
  align,
  style,
  ...rest
}: AppTextProps) {
  const { lang: currentLang } = useLang();
  const { colors } = useTheme();
  const spec = VARIANTS[variant];
  const textLang = lang ?? currentLang;
  const rtl = isRtl(textLang);

  return (
    <RNText
      {...rest}
      style={[
        {
          color: colors[tone],
          fontFamily: fontFamilyFor(textLang, spec.kind, weight ?? spec.weight),
          fontSize: spec.size,
          lineHeight: spec.lineHeight,
          writingDirection: rtl ? "rtl" : "ltr",
          textAlign: align ?? (rtl ? "right" : "left"),
        },
        spec.uppercase ? { textTransform: "uppercase", letterSpacing: spec.letterSpacing } : null,
        spec.tabular ? { fontVariant: ["tabular-nums"] } : null,
        style,
      ]}
    />
  );
}
