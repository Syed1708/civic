"use client";

import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter } from "next/navigation";
import type { Lang } from "@civic/core";
import { translator, type TranslationKey } from "@civic/i18n";
import { LANG_COOKIE } from "@/lib/i18n";

interface LangContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  dir: "ltr" | "rtl";
}

const LangContext = createContext<LangContextValue | null>(null);

function dirFor(lang: Lang): "ltr" | "rtl" {
  return lang === "ar" || lang === "ps" ? "rtl" : "ltr";
}

export function LanguageProvider({
  initialLang,
  children,
}: {
  initialLang: Lang;
  children: React.ReactNode;
}) {
  const [lang, setLangState] = useState<Lang>(initialLang);
  const [syncedLang, setSyncedLang] = useState<Lang>(initialLang);
  const router = useRouter();

  if (syncedLang !== initialLang) {
    setSyncedLang(initialLang);
    setLangState(initialLang);
  }

  useEffect(() => {
    document.documentElement.lang = initialLang;
    document.documentElement.dir = dirFor(initialLang);
  }, [initialLang]);

  const setLang = useCallback(
    (next: Lang) => {
      document.cookie = `${LANG_COOKIE}=${next};path=/;max-age=${60 * 60 * 24 * 365};samesite=lax`;
      document.documentElement.lang = next;
      document.documentElement.dir = dirFor(next);
      setLangState(next);

      void fetch("/api/lang", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang: next }),
      })
        .catch(() => undefined)
        .finally(() => router.refresh());
    },
    [router],
  );

  const translate = translator(lang);

  return (
    <LangContext.Provider
      value={{
        lang,
        setLang,
        t: (key, vars) => (vars ? translate(key, vars) : translate(key)),
        dir: dirFor(lang),
      }}
    >
      {children}
    </LangContext.Provider>
  );
}

export function useLang() {
  const ctx = useContext(LangContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}
