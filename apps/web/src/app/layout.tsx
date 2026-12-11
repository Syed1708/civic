import type { Metadata, Viewport } from "next";
import { Inter, Noto_Sans_Bengali, Noto_Naskh_Arabic } from "next/font/google";
import { LanguageProvider } from "@/components/language-provider";
import { getContentSettings } from "@/lib/lang";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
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

export const metadata: Metadata = {
  title: {
    default: "Civic — Préparation à l'examen civique",
    template: "%s · Civic",
  },
  description:
    "Préparez l'examen civique français (40 questions, 45 minutes) en français et dans votre langue : bengali, anglais, arabe. Entraînement module par module et examens blancs.",
  keywords: [
    "examen civique",
    "naturalisation",
    "carte de résident",
    "CSP",
    "QCM civique",
    "নাগরিক পরীক্ষা",
  ],
  openGraph: {
    title: "Civic — Préparation à l'examen civique",
    description:
      "Entraînement module par module et examens blancs, en français et dans votre langue.",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#c2410c",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const settings = await getContentSettings();
  const lang = settings.uiLanguage;
  const dir = lang === "ar" || lang === "ps" ? "rtl" : "ltr";

  return (
    <html
      lang={lang}
      dir={dir}
      className={`${inter.variable} ${bengali.variable} ${arabic.variable}`}
    >
      <body className="min-h-dvh">
        <LanguageProvider initialLang={lang}>{children}</LanguageProvider>
      </body>
    </html>
  );
}
