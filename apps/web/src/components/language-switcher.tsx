"use client";

import { useState } from "react";
import { Globe, Check } from "lucide-react";
import type { Lang } from "@civic/core";
import { LANG_LABELS } from "@civic/core";
import { useLang } from "@/components/language-provider";
import { cn } from "@/lib/utils";

const LANGS: Lang[] = ["bn", "fr", "en", "ar", "ps"];

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("common.language")}
        className={cn(
          "inline-flex items-center gap-2 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink-soft",
          "transition-colors hover:border-brand-300 hover:text-ink",
        )}
      >
        <Globe className="size-3.5" />
        {compact ? LANG_LABELS[lang].native : LANG_LABELS[lang].native}
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <ul
            role="listbox"
            className="absolute right-0 z-50 mt-1.5 w-44 overflow-hidden rounded-xl border border-line bg-white p-1 shadow-lift"
          >
            {LANGS.map((code) => (
              <li key={code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={code === lang}
                  onClick={() => {
                    setLang(code);
                    setOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-sm",
                    "transition-colors hover:bg-brand-50",
                    code === lang ? "font-semibold text-brand-800" : "text-ink-soft",
                  )}
                >
                  <span className="flex items-center gap-2">
                    <span aria-hidden>{LANG_LABELS[code].flag}</span>
                    {LANG_LABELS[code].native}
                  </span>
                  {code === lang ? <Check className="size-3.5 text-brand-600" /> : null}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
