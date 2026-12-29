import type { Lang } from "@civic/core";

export interface ColorPalette {
  ink: string;
  inkSoft: string;
  muted: string;
  line: string;
  lineStrong: string;
  fieldBorder: string;
  surface: string;
  surfaceMuted: string;
  surfaceStrong: string;
  canvas: string;
  primary: string;
  primaryHover: string;
  primaryActive: string;
  accent: string;
  brand50: string;
  brand100: string;
  brand200: string;
  brand300: string;
  brand400: string;
  brand500: string;
  brand600: string;
  brand700: string;
  brand800: string;
  brand900: string;
  ok50: string;
  ok100: string;
  ok200: string;
  ok500: string;
  ok600: string;
  ok700: string;
  ok800: string;
  ok900: string;
  bad50: string;
  bad100: string;
  bad200: string;
  bad300: string;
  bad500: string;
  bad600: string;
  bad700: string;
  bad800: string;
  bad900: string;
  warn50: string;
  warn100: string;
  warn200: string;
  warn600: string;
  warn700: string;
  warn800: string;
  warn900: string;
  info: string;
}

export const lightColors: ColorPalette = {
  ink: "#231C18",
  inkSoft: "#453D38",
  muted: "#605955",
  line: "#E1DBD6",
  lineStrong: "#D0C9C3",
  fieldBorder: "#8E8681",
  surface: "#FFFDFB",
  surfaceMuted: "#F4EFEA",
  surfaceStrong: "#EBE5DF",
  canvas: "#F8F5F1",
  primary: "#B2450C",
  primaryHover: "#953500",
  primaryActive: "#7A2A01",
  accent: "#A83A00",
  brand50: "#FFF4E6",
  brand100: "#FEE5CA",
  brand200: "#FACC9F",
  brand300: "#F0A66C",
  brand400: "#E88040",
  brand500: "#D95F19",
  brand600: "#C54F0D",
  brand700: "#B2450C",
  brand800: "#953500",
  brand900: "#7A2A01",
  ok50: "#EAF8ED",
  ok100: "#D5F0DB",
  ok200: "#B4E4C0",
  ok500: "#44A264",
  ok600: "#287B46",
  ok700: "#1B6236",
  ok800: "#174B2A",
  ok900: "#153921",
  bad50: "#FFEFED",
  bad100: "#FFDEDB",
  bad200: "#FFC5BF",
  bad300: "#F69B94",
  bad500: "#E24947",
  bad600: "#C12D30",
  bad700: "#9E2225",
  bad800: "#7C1D1E",
  bad900: "#5F1A19",
  warn50: "#FEF4E3",
  warn100: "#FCE9C6",
  warn200: "#F4D29B",
  warn600: "#9F6713",
  warn700: "#845011",
  warn800: "#6B3E0F",
  warn900: "#55310F",
  info: "#0E6F81",
};

export const darkColors: ColorPalette = {
  ink: "#F5F1EC",
  inkSoft: "#D6D0C9",
  muted: "#ABA39C",
  line: "#3B342F",
  lineStrong: "#574E48",
  fieldBorder: "#847973",
  surface: "#1C1612",
  surfaceMuted: "#261F1A",
  surfaceStrong: "#332B26",
  canvas: "#130D09",
  primary: "#B64C1B",
  primaryHover: "#9E3E0E",
  primaryActive: "#83330D",
  accent: "#F5AB71",
  brand50: "#2F1A11",
  brand100: "#422213",
  brand200: "#5D2F19",
  brand300: "#804224",
  brand400: "#C56A3E",
  brand500: "#D06D3D",
  brand600: "#C05624",
  brand700: "#B14B1D",
  brand800: "#943B12",
  brand900: "#762E0D",
  ok50: "#132518",
  ok100: "#193220",
  ok200: "#25452F",
  ok500: "#41AA66",
  ok600: "#2F814C",
  ok700: "#8CD9A1",
  ok800: "#ADE4BB",
  ok900: "#CAEBD1",
  bad50: "#341816",
  bad100: "#461F1D",
  bad200: "#632D2A",
  bad300: "#883835",
  bad500: "#E54C4A",
  bad600: "#C13234",
  bad700: "#FFABA3",
  bad800: "#FFC2BC",
  bad900: "#FFD5D1",
  warn50: "#2C210E",
  warn100: "#3B2B0D",
  warn200: "#573D0F",
  warn600: "#9D671C",
  warn700: "#EABB79",
  warn800: "#F2CE9D",
  warn900: "#F5DDBD",
  info: "#65B2C4",
};

export const radius = {
  sm: 8,
  md: 10,
  lg: 12,
  xl: 16,
  card: 18,
  pill: 999,
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  section: 28,
} as const;

export const fontWeights = {
  regular: "regular",
  medium: "medium",
  semibold: "semibold",
  bold: "bold",
} as const;

export type FontWeight = keyof typeof fontWeights;
export type FontKind = "sans" | "display";

export const fontFamilies = {
  sans: {
    regular: "Inter_400Regular",
    medium: "Inter_500Medium",
    semibold: "Inter_600SemiBold",
    bold: "Inter_700Bold",
  },
  display: {
    regular: "Newsreader_400Regular",
    medium: "Newsreader_500Medium",
    semibold: "Newsreader_600SemiBold",
    bold: "Newsreader_700Bold",
  },
  bengali: {
    regular: "NotoSansBengali_400Regular",
    medium: "NotoSansBengali_500Medium",
    semibold: "NotoSansBengali_600SemiBold",
    bold: "NotoSansBengali_700Bold",
  },
  arabic: {
    regular: "NotoNaskhArabic_400Regular",
    medium: "NotoNaskhArabic_500Medium",
    semibold: "NotoNaskhArabic_600SemiBold",
    bold: "NotoNaskhArabic_700Bold",
  },
} as const;

export function fontFamilyFor(
  lang: Lang,
  kind: FontKind = "sans",
  weight: FontWeight = "regular",
): string {
  if (lang === "bn") return fontFamilies.bengali[weight];
  if (lang === "ar" || lang === "ps") return fontFamilies.arabic[weight];
  return fontFamilies[kind][weight];
}

export interface ShadowStyle {
  shadowColor: string;
  shadowOpacity: number;
  shadowRadius: number;
  shadowOffset: { width: number; height: number };
  elevation: number;
}

export const shadows: { light: { card: ShadowStyle; lift: ShadowStyle }; dark: { card: ShadowStyle; lift: ShadowStyle } } = {
  light: {
    card: {
      shadowColor: "#231C18",
      shadowOpacity: 0.07,
      shadowRadius: 14,
      shadowOffset: { width: 0, height: 5 },
      elevation: 2,
    },
    lift: {
      shadowColor: "#231C18",
      shadowOpacity: 0.12,
      shadowRadius: 20,
      shadowOffset: { width: 0, height: 10 },
      elevation: 5,
    },
  },
  dark: {
    card: {
      shadowColor: "#000000",
      shadowOpacity: 0.38,
      shadowRadius: 16,
      shadowOffset: { width: 0, height: 6 },
      elevation: 3,
    },
    lift: {
      shadowColor: "#000000",
      shadowOpacity: 0.5,
      shadowRadius: 22,
      shadowOffset: { width: 0, height: 12 },
      elevation: 6,
    },
  },
};
