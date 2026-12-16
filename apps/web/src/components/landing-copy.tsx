import type { Lang } from "@civic/core";
import type { TranslationKey } from "@civic/i18n";
import { getT } from "@/lib/i18n";

const THEMES: {
  quota: number;
  labelKey: TranslationKey;
  color: string;
}[] = [
  { quota: 11, color: "var(--color-brand-600)", labelKey: "landing.themePrinciples" },
  { quota: 11, color: "var(--color-ok-600)", labelKey: "landing.themeRights" },
  { quota: 8, color: "#7c3aed", labelKey: "landing.themeHistory" },
  { quota: 6, color: "#1d4ed8", labelKey: "landing.themeInstitutions" },
  { quota: 4, color: "#db2777", labelKey: "landing.themeLife" },
];

export function LandingCopy({ lang }: { lang: Lang }) {
  const t = getT(lang);

  return (
    <div className="mt-6 card p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">
        {t("landing.splitTitle")}
      </p>

      <div className="mt-3.5 flex h-3 overflow-hidden rounded-full">
        {THEMES.map((theme) => (
          <div
            key={theme.labelKey}
            style={{ width: `${(theme.quota / 40) * 100}%`, background: theme.color }}
            title={`${t(theme.labelKey)} — ${theme.quota}`}
          />
        ))}
      </div>

      <ul className="mt-4 grid gap-2">
        {THEMES.map((theme) => (
          <li key={theme.labelKey} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: theme.color }}
                aria-hidden
              />
              <span className="truncate text-ink-soft">{t(theme.labelKey)}</span>
            </span>
            <span className="font-bold text-ink">{theme.quota}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
