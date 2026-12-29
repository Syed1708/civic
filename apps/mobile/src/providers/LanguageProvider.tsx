import AsyncStorage from "@react-native-async-storage/async-storage";
import { LANGS, isRtl as isRtlLang, type Lang } from "@civic/core";
import { translator, type TranslationKey } from "@civic/i18n";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

const LANG_STORAGE_KEY = "civic_lang_mobile";

export type TextDirection = "ltr" | "rtl";

export interface LanguageValue {
  lang: Lang;
  dir: TextDirection;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  setLang: (lang: Lang) => void;
}

const LanguageContext = createContext<LanguageValue | null>(null);

function normalizeLang(value: string | null | undefined): Lang | null {
  if (!value) return null;
  return (LANGS as readonly string[]).includes(value) ? (value as Lang) : null;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("bn");

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LANG_STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        const normalized = normalizeLang(stored);
        if (normalized) setLangState(normalized);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    void AsyncStorage.setItem(LANG_STORAGE_KEY, next).catch(() => undefined);
  }, []);

  const value = useMemo<LanguageValue>(() => {
    const translate = translator(lang);
    return {
      lang,
      dir: isRtlLang(lang) ? "rtl" : "ltr",
      t: (key, vars) => (vars ? translate(key, vars) : translate(key)),
      setLang,
    };
  }, [lang, setLang]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang(): LanguageValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used inside LanguageProvider");
  return ctx;
}
