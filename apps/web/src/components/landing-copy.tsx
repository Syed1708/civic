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
  { quota: 8, color: "var(--color-warn-600)", labelKey: "landing.themeHistory" },
  { quota: 6, color: "var(--color-info)", labelKey: "landing.themeInstitutions" },
  { quota: 4, color: "var(--color-bad-500)", labelKey: "landing.themeLife" },
];

export function LandingCopy({ lang }: { lang: Lang }) {
  const t = getT(lang);

  return (
    <div className="mt-7 rounded-2xl border border-line bg-surface p-5 shadow-card">
      <p className="text-xs font-semibold text-muted">{t("landing.splitTitle")}</p>

      <div className="mt-4 flex h-2.5 gap-1 overflow-hidden rounded-full">
        {THEMES.map((theme) => (
          <div
            key={theme.labelKey}
            className="h-full rounded-full"
            style={{ flexGrow: theme.quota, flexBasis: 0, background: theme.color }}
            title={`${t(theme.labelKey)} — ${theme.quota}`}
          />
        ))}
      </div>

      <ul className="mt-5 grid gap-2.5">
        {THEMES.map((theme) => (
          <li key={theme.labelKey} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2.5">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: theme.color }}
                aria-hidden
              />
              <span className="truncate text-ink-soft">{t(theme.labelKey)}</span>
            </span>
            <span className="font-semibold tabular-nums text-ink">{theme.quota}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
