import type { Metadata } from "next";
import { notFound } from "next/navigation";
import {
  BookOpen,
  Building2,
  Check,
  ChevronDown,
  Download,
  FileText,
  Globe2,
  Layers,
} from "lucide-react";
import { TRANSLATION_LANGS } from "@civic/core";
import { getT } from "@/lib/i18n";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { isSeoLocale, localizedAlternates } from "@/lib/seo-locales";
import { getLicenceStats } from "@/lib/public-content";
import { getSiteSettings } from "@/lib/site-settings";
import { isPublicPageEnabled } from "@/lib/public-pages";
import { B2bQuoteForm } from "@/components/b2b-quote-form";
import type { TranslationKey } from "@civic/i18n";

const INCLUDE_KEYS: TranslationKey[] = [
  "b2b.includeItem1",
  "b2b.includeItem2",
  "b2b.includeItem3",
  "b2b.includeItem4",
  "b2b.includeItem5",
];

const STEP_KEYS: TranslationKey[] = [
  "b2b.step1",
  "b2b.step2",
  "b2b.step3",
  "b2b.step4",
  "b2b.step5",
];

const FAQ_ITEMS: { q: TranslationKey; a: TranslationKey }[] = [
  { q: "b2b.faq1Q", a: "b2b.faq1A" },
  { q: "b2b.faq2Q", a: "b2b.faq2A" },
  { q: "b2b.faq3Q", a: "b2b.faq3A" },
  { q: "b2b.faq4Q", a: "b2b.faq4A" },
];

const SAMPLE_FORMATS = [
  { format: "json", labelKey: "b2b.sampleJson" as const },
  { format: "csv", labelKey: "b2b.sampleCsv" as const },
  { format: "moodle", labelKey: "b2b.sampleMoodle" as const },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isSeoLocale(lang)) return {};
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "organismes")) return {};
  const t = getT(lang);
  return {
    title: t("b2b.title"),
    description: t("b2b.subtitle"),
    alternates: localizedAlternates(lang, "/organismes"),
  };
}

export default async function OrganismesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  if (!isSeoLocale(lang)) notFound();
  const site = await getSiteSettings();
  if (!isPublicPageEnabled(site, "organismes")) notFound();
  const t = getT(lang);
  const num = new Intl.NumberFormat(INTL_LOCALES[lang]);
  const { knowledgeCount } = await getLicenceStats();

  const stats = [
    { icon: BookOpen, value: num.format(knowledgeCount), label: t("b2b.statQuestions") },
    { icon: Building2, value: num.format(3), label: t("b2b.statPathways") },
    { icon: Layers, value: num.format(5), label: t("b2b.statThemes") },
    { icon: Globe2, value: num.format(TRANSLATION_LANGS.length), label: t("b2b.statLanguages") },
  ];

  return (
    <div className="animate-in space-y-10">
      <header className="max-w-3xl">
        <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-surface px-3 py-1 text-xs font-bold uppercase tracking-wide text-accent">
          <Building2 className="size-3.5" />
          {t("b2b.badge")}
        </span>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
          {t("b2b.title")}
        </h1>
        <p className="mt-3 text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
          {t("b2b.subtitle")}
        </p>
      </header>

      <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-3 p-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <dd className="text-lg font-extrabold tracking-tight text-ink">{stat.value}</dd>
                <dt className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {stat.label}
                </dt>
              </div>
            </div>
          );
        })}
      </dl>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:items-start">
        <div className="space-y-6">
          <section className="card p-5 sm:p-6">
            <h2 className="text-xl font-extrabold tracking-tight text-ink">
              {t("b2b.includesTitle")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("b2b.includesBody")}</p>
            <ul className="mt-4 grid gap-2.5">
              {INCLUDE_KEYS.map((key) => (
                <li key={key} className="flex items-start gap-2 text-sm leading-relaxed text-ink-soft">
                  <Check className="mt-0.5 size-4 shrink-0 text-accent" />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                <FileText className="size-5" />
              </span>
              <div className="min-w-0">
                <h2 className="text-lg font-extrabold tracking-tight text-ink">
                  {t("b2b.formatsTitle")}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                  {t("b2b.formatsBody")}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {["JSON", "CSV / Excel", "Moodle XML"].map((format) => (
                    <span
                      key={format}
                      className="rounded-full border border-line bg-surface-muted px-2.5 py-1 font-mono text-[11px] font-bold text-ink-soft"
                    >
                      {format}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">
              {t("b2b.sampleTitle")}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("b2b.sampleBody")}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {SAMPLE_FORMATS.map((item) => (
                <a
                  key={item.format}
                  href={`/api/organismes/echantillon?format=${item.format}`}
                  className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-3.5 text-sm font-bold text-ink hover:border-brand-300"
                >
                  <Download className="size-4 text-accent" />
                  {t(item.labelKey)}
                </a>
              ))}
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">{t("b2b.sampleLicense")}</p>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">
              {t("b2b.pricingTitle")}
            </h2>
            <p className="mt-2 text-xl font-extrabold tracking-tight text-accent">
              {t("b2b.pricingValue")}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("b2b.pricingBody")}</p>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">
              {t("b2b.stepsTitle")}
            </h2>
            <ol className="mt-4 grid gap-2.5">
              {STEP_KEYS.map((key, index) => (
                <li key={key} className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-extrabold text-accent">
                    {num.format(index + 1)}
                  </span>
                  <span>{t(key)}</span>
                </li>
              ))}
            </ol>
          </section>
        </div>

        <div className="space-y-6">
          <section id="devis" className="card scroll-mt-24 p-5 sm:p-6">
            <h2 className="text-lg font-extrabold tracking-tight text-ink">
              {t("b2b.formTitle")}
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-muted">{t("b2b.formBody")}</p>
            <div className="mt-4">
              <B2bQuoteForm lang={lang} />
            </div>
          </section>

          <section className="card overflow-hidden">
            <h2 className="border-b border-line px-5 py-4 text-lg font-extrabold tracking-tight text-ink">
              {t("landing.faqTitle")}
            </h2>
            <div className="divide-y divide-line">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-bold text-ink [&::-webkit-details-marker]:hidden">
                    <span>{t(item.q)}</span>
                    <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{t(item.a)}</p>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
