import type { Lang } from "@civic/core";

const THEMES: {
  quota: number;
  label: Record<Lang, string>;
  color: string;
}[] = [
  { quota: 11, color: "var(--color-brand-600)", label: { fr: "Principes et valeurs", bn: "নীতি ও মূল্যবোধ", en: "Principles and values", ar: "المبادئ والقيم", ps: "اصول او ارزښتونه" } },
  { quota: 11, color: "var(--color-ok-600)", label: { fr: "Droits et devoirs", bn: "অধিকার ও কর্তব্য", en: "Rights and duties", ar: "الحقوق والواجبات", ps: "حقونه او واجبات" } },
  { quota: 8, color: "#7c3aed", label: { fr: "Histoire et culture", bn: "ইতিহাস ও সংস্কৃতি", en: "History and culture", ar: "التاريخ والثقافة", ps: "تاریخ او کلتور" } },
  { quota: 6, color: "#1d4ed8", label: { fr: "Institutions", bn: "প্রতিষ্ঠান", en: "Institutions", ar: "المؤسسات", ps: "مؤسسې" } },
  { quota: 4, color: "#db2777", label: { fr: "Vie en France", bn: "ফ্রান্সে জীবন", en: "Life in France", ar: "الحياة في فرنسا", ps: "په فرانسه کې ژوند" } },
];

export function LandingCopy({ lang }: { lang: Lang }) {
  return (
    <div className="mt-6 card p-5">
      <p className="text-xs font-bold uppercase tracking-wider text-muted">
        {lang === "bn" ? "৪০টি প্রশ্নের বণ্টন" : lang === "ar" ? "توزيع 40 سؤالًا" : lang === "en" ? "The 40-question split" : "Répartition des 40 questions"}
      </p>

      <div className="mt-3.5 flex h-3 overflow-hidden rounded-full">
        {THEMES.map((theme) => (
          <div
            key={theme.label[lang]}
            style={{ width: `${(theme.quota / 40) * 100}%`, background: theme.color }}
            title={`${theme.label[lang]} — ${theme.quota}`}
          />
        ))}
      </div>

      <ul className="mt-4 grid gap-2">
        {THEMES.map((theme) => (
          <li key={theme.label[lang]} className="flex items-center justify-between gap-3 text-sm">
            <span className="flex min-w-0 items-center gap-2">
              <span
                className="size-2.5 shrink-0 rounded-full"
                style={{ background: theme.color }}
                aria-hidden
              />
              <span className="truncate text-ink-soft">{theme.label[lang]}</span>
            </span>
            <span className="font-bold text-ink">{theme.quota}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
