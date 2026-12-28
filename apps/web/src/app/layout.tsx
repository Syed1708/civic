import type { Metadata, Viewport } from "next";
import { Inter, Newsreader, Noto_Sans_Bengali, Noto_Naskh_Arabic } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import { getContentSettings, getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getRequestLocale } from "@/lib/request-locale";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

const bengali = Noto_Sans_Bengali({
  variable: "--font-bengali-loaded",
  subsets: ["bengali"],
  weight: ["400", "500", "600", "700", "800"],
  display: "swap",
});

const arabic = Noto_Naskh_Arabic({
  variable: "--font-arabic-loaded",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

function metadataBaseUrl(): URL {
  const raw = process.env.NEXT_PUBLIC_APP_URL?.trim();
  try {
    return new URL(raw ? raw : "http://localhost:3000");
  } catch {
    return new URL("http://localhost:3000");
  }
}

export async function generateMetadata(): Promise<Metadata> {
  const pathLocale = await getRequestLocale();
  const lang = pathLocale ?? (await getLang());
  const t = getT(lang);
  return {
    metadataBase: metadataBaseUrl(),
    title: {
      default: t("meta.title"),
      template: "%s · Civic",
    },
    description: t("meta.description"),
    keywords: [
      "examen civique",
      "naturalisation",
      "carte de résident",
      "CSP",
      "QCM civique",
      "নাগরিক পরীক্ষা",
    ],
    openGraph: {
      title: t("meta.title"),
      description: t("meta.ogDescription"),
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: t("meta.title"),
      description: t("meta.ogDescription"),
    },
  };
}

export const viewport: Viewport = {
  themeColor: "#b2450c",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getContentSettings();
  const pathLocale = await getRequestLocale();
  const lang = pathLocale ?? settings.uiLanguage;
  const dir = lang === "ar" || lang === "ps" ? "rtl" : "ltr";

  return (
    <html
      lang={lang}
      dir={dir}
      className={`${inter.variable} ${newsreader.variable} ${bengali.variable} ${arabic.variable}${settings.darkMode ? " dark" : ""}`}
    >
      <body className="min-h-dvh">
        <LanguageProvider initialLang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
