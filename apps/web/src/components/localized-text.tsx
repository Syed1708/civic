import type { Lang, Localized } from "@civic/core";
import { isRtl } from "@civic/core";
import { cn } from "@/lib/utils";

interface LocalizedTextProps {
  text: Localized;
  lang: Lang;
  showFrench?: boolean;
  showTranslation?: boolean;
  className?: string;
  primaryClassName?: string;
  secondaryClassName?: string;
}

export function LocalizedText({
  text,
  lang,
  showFrench = true,
  showTranslation = true,
  className,
  primaryClassName = "text-[15px] font-semibold text-ink leading-snug",
  secondaryClassName = "text-[13px] text-ink-soft leading-relaxed",
}: LocalizedTextProps) {
  const translation = lang !== "fr" ? text[lang] : null;
  const hasTranslation = Boolean(showTranslation && translation && translation.trim());

  if (!hasTranslation) {
    return (
      <span lang="fr" dir="ltr" className={cn("block", primaryClassName, className)}>
        {text.fr}
      </span>
    );
  }

  if (!showFrench) {
    return (
      <span
        lang={lang}
        dir={isRtl(lang) ? "rtl" : "ltr"}
        className={cn("block", primaryClassName, className)}
      >
        {translation}
      </span>
    );
  }

  return (
    <span className={cn("flex flex-col gap-1", className)}>
      <span lang="fr" dir="ltr" className={cn("block", primaryClassName)}>
        {text.fr}
      </span>
      <span
        lang={lang}
        dir={isRtl(lang) ? "rtl" : "ltr"}
        className={cn("block", secondaryClassName)}
      >
        {translation}
      </span>
    </span>
  );
}
