"use client";

import { useState } from "react";
import { Check, ChevronDown, Globe } from "lucide-react";
import type { Lang } from "@civic/core";
import { LANG_LABELS } from "@civic/core";
import { useLang } from "@/components/language-provider";
import { cn } from "@/lib/utils";

const LANGS: Lang[] = ["bn", "fr", "en", "ar", "ps"];

export function LanguageSwitcher({ compact = false }: { compact?: boolean }) {
  const { lang, setLang, t } = useLang();
  const [open, setOpen] = useState(false);

  return (
    <div
      className="relative"
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={t("common.language")}
        className={cn(
          "inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-xs font-semibold text-ink-soft",
          "transition-colors hover:border-line-strong hover:bg-surface-muted hover:text-ink",
        )}
      >
        <Globe className="size-4 text-muted" />
        <span className={cn("hidden sm:inline", compact && "sm:sr-only xl:not-sr-only")}>
          {LANG_LABELS[lang].native}
        </span>
        <ChevronDown
          className={cn("size-3.5 text-muted transition-transform duration-150", open && "rotate-180")}
        />
      </button>

      {open ? (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <ul
            role="listbox"
            className="absolute end-0 z-50 mt-2 w-48 overflow-hidden rounded-2xl border border-line bg-surface p-1.5 shadow-lift"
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
                    "flex w-full items-center justify-between rounded-xl px-3 py-2 text-start text-sm transition-colors hover:bg-surface-muted",
                    code === lang ? "font-semibold text-accent" : "text-ink-soft",
                  )}
                >
                  <span>{LANG_LABELS[code].native}</span>
                  {code === lang ? <Check className="size-4 text-accent" /> : null}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}
