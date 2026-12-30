import { isRtl, type Lang } from "@civic/core";
import RenderHTML, {
  type CustomBlockRenderer,
  type MixedStyleDeclaration,
} from "@native-html/render";
import * as WebBrowser from "expo-web-browser";
import { Image } from "expo-image";
import { useMemo, type ComponentProps } from "react";
import { useWindowDimensions } from "react-native";

import { absoluteUrl } from "@/lib/api";
import { useMediaHeaders } from "@/lib/media";
import { useTheme } from "@/theme/ThemeProvider";
import { fontFamilyFor } from "@/theme/tokens";

type ImgRendererProps = ComponentProps<CustomBlockRenderer>;

export function RichText({ html, lang }: { html: string; lang: Lang }) {
  const { colors } = useTheme();
  const { width } = useWindowDimensions();
  const headers = useMediaHeaders();
  const contentWidth = Math.max(200, width - 72);
  const rtl = isRtl(lang);

  const baseStyle = useMemo<MixedStyleDeclaration>(
    () => ({
      color: colors.inkSoft,
      fontSize: 15,
      lineHeight: 24,
      fontFamily: fontFamilyFor(lang, "sans", "regular"),
      writingDirection: rtl ? "rtl" : "ltr",
      textAlign: rtl ? "right" : "left",
    }),
    [colors, lang, rtl],
  );

  const tagsStyles = useMemo<Record<string, MixedStyleDeclaration>>(
    () => ({
      p: { marginTop: 8, marginBottom: 8 },
      h1: {
        color: colors.ink,
        fontSize: 22,
        lineHeight: 28,
        fontFamily: fontFamilyFor(lang, "display", "semibold"),
        marginTop: 18,
        marginBottom: 8,
      },
      h2: {
        color: colors.ink,
        fontSize: 20,
        lineHeight: 26,
        fontFamily: fontFamilyFor(lang, "display", "semibold"),
        marginTop: 16,
        marginBottom: 8,
      },
      h3: {
        color: colors.ink,
        fontSize: 17,
        lineHeight: 23,
        fontFamily: fontFamilyFor(lang, "sans", "bold"),
        marginTop: 14,
        marginBottom: 6,
      },
      h4: {
        color: colors.ink,
        fontSize: 15,
        lineHeight: 21,
        fontFamily: fontFamilyFor(lang, "sans", "bold"),
        marginTop: 12,
        marginBottom: 6,
      },
      strong: { color: colors.ink, fontFamily: fontFamilyFor(lang, "sans", "bold") },
      em: { fontStyle: "italic" },
      a: { color: colors.accent, textDecorationLine: "underline" },
      ul: {
        marginTop: 8,
        marginBottom: 8,
        paddingLeft: rtl ? 0 : 18,
        paddingRight: rtl ? 18 : 0,
        listStyleType: "disc",
      },
      ol: {
        marginTop: 8,
        marginBottom: 8,
        paddingLeft: rtl ? 0 : 18,
        paddingRight: rtl ? 18 : 0,
        listStyleType: "decimal",
      },
      li: { marginTop: 3, marginBottom: 3 },
      blockquote: {
        marginVertical: 12,
        borderLeftWidth: 3,
        borderLeftColor: colors.brand300,
        backgroundColor: colors.brand50,
        paddingHorizontal: 12,
        paddingVertical: 10,
        borderRadius: 8,
      },
      code: {
        backgroundColor: colors.surfaceStrong,
        paddingHorizontal: 4,
        paddingVertical: 2,
        borderRadius: 4,
        fontFamily: "monospace",
        fontSize: 13,
      },
      pre: {
        backgroundColor: colors.surfaceMuted,
        padding: 12,
        borderRadius: 12,
        marginVertical: 10,
      },
      hr: { marginVertical: 14, backgroundColor: colors.line, height: 1 },
      th: {
        color: colors.ink,
        backgroundColor: colors.surfaceMuted,
        padding: 6,
        borderWidth: 1,
        borderColor: colors.line,
        fontFamily: fontFamilyFor(lang, "sans", "bold"),
      },
      td: {
        color: colors.inkSoft,
        padding: 6,
        borderWidth: 1,
        borderColor: colors.line,
      },
      table: { marginVertical: 10, borderWidth: 1, borderColor: colors.line },
    }),
    [colors, lang, rtl],
  );

  const renderers = useMemo(
    () => ({
      img: ({ tnode }: ImgRendererProps) => {
        const src = tnode.attributes.src;
        if (!src) return null;
        const uri = absoluteUrl(src);
        if (!uri) return null;
        const alt = tnode.attributes.alt;
        return (
          <Image
            source={{ uri, headers }}
            style={{
              width: "100%",
              height: 200,
              borderRadius: 12,
              marginVertical: 10,
              borderWidth: 1,
              borderColor: colors.line,
            }}
            contentFit="contain"
            accessibilityLabel={alt || undefined}
          />
        );
      },
    }),
    [colors.line, headers],
  );

  return (
    <RenderHTML
      contentWidth={contentWidth}
      source={{ html }}
      baseStyle={baseStyle}
      tagsStyles={tagsStyles}
      renderers={renderers}
      renderersProps={{
        a: {
          onPress: (_event, href) => {
            void WebBrowser.openBrowserAsync(href);
          },
        },
      }}
      defaultTextProps={{ selectable: true }}
    />
  );
}
