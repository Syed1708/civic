"use client";

import type { Lang, Localized } from "@civic/core";
import { LANG_LABELS, isRtl } from "@civic/core";
import { cn } from "@/lib/utils";

/**
 * Renders a French line plus the learner's chosen translation.
 * The French line stays visible in a lighter weight so the exam language
 * is always present, while the translation carries the meaning.
 */
export function Bilingual({
  text,
  lang,
  showFrench,
  showTranslation,
  size = "md",
  className,
}: {
  text: Localized;
  lang: Lang;
  showFrench: boolean;
  showTranslation: boolean;
  size?: "sm" | "md" | "lg";
  className?: string;
}) {
  const translation = lang !== "fr" ? text[lang] : null;
  const hasTranslation = Boolean(translation && translation.trim());

  const sizes = {
    sm: { primary: "text-sm", secondary: "text-[12px]" },
    md: { primary: "text-[15px]", secondary: "text-[13px]" },
    lg: { primary: "text-lg sm:text-xl", secondary: "text-sm" },
  }[size];

  // No translation available: show French as the primary line.
  if (!hasTranslation || !showTranslation) {
    return (
      <span className={cn("block text-ink leading-snug", sizes.primary, className)}>
        {text.fr}
      </span>
    );
  }

  if (!showFrench) {
    return (
      <span
        lang={lang}
        dir={isRtl(lang) ? "rtl" : "ltr"}
        className={cn("block font-medium text-ink leading-snug", sizes.primary, className)}
      >
        {translation}
      </span>
    );
  }

  return (
    <span className={cn("flex flex-col gap-1", className)}>
      <span className={cn("block font-semibold text-ink leading-snug", sizes.primary)}>
        {text.fr}
      </span>
      <span
        lang={lang}
        dir={isRtl(lang) ? "rtl" : "ltr"}
        className={cn("block text-ink-soft leading-relaxed", sizes.secondary)}
      >
        {translation}
      </span>
    </span>
  );
}

export function LangTag({ lang }: { lang: Lang }) {
  if (lang === "fr") return null;
  return (
    <span className="rounded bg-surface-strong px-1.5 py-0.5 text-[10px] font-bold tracking-wide text-muted uppercase">
      {LANG_LABELS[lang].latin}
    </span>
  );
}
