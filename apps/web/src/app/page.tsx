import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  BookMarked,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  Flame,
  Globe2,
  Layers,
  LineChart,
  ShieldCheck,
  Target,
  Timer,
} from "lucide-react";
import { TRANSLATION_LANGS } from "@civic/core";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LandingCopy } from "@/components/landing-copy";
import { Progress } from "@/components/ui/progress";
import { getT } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getSession } from "@/lib/session";
import { getSiteSettings } from "@/lib/site-settings";
import { getInitialDarkMode } from "@/lib/theme";
import { publicPagesFromSettings } from "@/lib/public-pages";
import { MaintenanceScreen } from "@/components/maintenance-screen";
import { getLandingCounts } from "@/lib/content";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { FAQ_ITEMS, OFFICIAL_SOURCES } from "@/lib/public-faq";
import { localePath } from "@/lib/seo-locales";

const SOURCES = OFFICIAL_SOURCES;

export async function generateMetadata(): Promise<Metadata> {
  const lang = await getLang();
  const t = getT(lang);
  return {
    description: t("meta.description"),
    alternates: { canonical: "/" },
    openGraph: {
      title: t("meta.title"),
      description: t("meta.ogDescription"),
      url: "/",
      type: "website",
    },
  };
}

export default async function HomePage() {
  const lang = await getLang();
  const t = getT(lang);
  const site = await getSiteSettings();
  if (site.maintenanceMode) {
    return <MaintenanceScreen lang={lang} message={site.maintenanceMessage} />;
  }
  const pages = publicPagesFromSettings(site);
  const initialDark = await getInitialDarkMode();
  const session = await getSession();
  const counts = await getLandingCounts();
  const numberFormatter = new Intl.NumberFormat(INTL_LOCALES[lang]);

  const features = [
    { icon: Layers, title: t("landing.featureModulesTitle"), body: t("landing.featureModulesBody") },
    { icon: Timer, title: t("landing.featureExamTitle"), body: t("landing.featureExamBody") },
    { icon: Globe2, title: t("landing.featureLanguagesTitle"), body: t("landing.featureLanguagesBody") },
    { icon: LineChart, title: t("landing.featureProgressTitle"), body: t("landing.featureProgressBody") },
  ];

  const previewRows = [
    { label: t("landing.themePrinciples"), value: 78 },
    { label: t("landing.themeRights"), value: 64 },
    { label: t("landing.themeHistory"), value: 41 },
  ];

  const faqJsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ_ITEMS.map((item) => ({
      "@type": "Question",
      name: t(item.q),
      acceptedAnswer: { "@type": "Answer", text: t(item.a) },
    })),
  };

  return (
    <div className="mx-auto min-h-dvh w-full sm:w-[90%] lg:w-[85%]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <SiteHeader
        user={
          session?.user
            ? {
                name: session.user.name,
                email: session.user.email,
                role: (session.user as { role?: string }).role,
              }
            : null
        }
        pages={pages}
        initialDark={initialDark}
      />

      <main>
        <section className="relative overflow-hidden border-b border-line">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 [background:radial-gradient(65%_55%_at_85%_-8%,var(--color-brand-100),transparent_70%)]"
          />
          <div
            aria-hidden
            className="pinstripe pointer-events-none absolute inset-y-0 end-0 hidden w-[46%] opacity-60 lg:block [mask-image:linear-gradient(to_left,black,transparent)]"
          />
          <div className="relative grid w-full gap-12 px-4 pt-12 pb-14 sm:px-6 sm:pt-16 lg:grid-cols-[minmax(0,1.08fr)_minmax(0,0.92fr)] lg:items-center lg:gap-12 lg:pb-20">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">
                <ShieldCheck className="size-3.5" />
                {t("landing.badge")}
              </span>

              <h1 className="mt-4 text-balance text-[2.4rem] font-semibold leading-[1.04] tracking-tight text-ink sm:text-[3.25rem]">
                {t("landing.title")}
              </h1>

              <p className="mt-5 max-w-xl text-pretty text-base leading-relaxed text-ink-soft sm:text-[17px]">
                {t("landing.subtitle")}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center gap-2 rounded-xl bg-primary px-6 text-sm font-semibold text-white shadow-sm transition-[background-color,transform] duration-150 hover:bg-primary-hover active:scale-[0.98]"
                >
                  {t("landing.ctaStart")}
                  <ArrowRight className="size-4 rtl:rotate-180" />
                </Link>
                {pages.examGuide ? (
                  <Link
                    href={localePath(lang, "/examen-civique")}
                    className="group inline-flex h-12 items-center gap-2 rounded-xl px-2 text-sm font-semibold text-ink-soft transition-colors hover:text-accent"
                  >
                    <ClipboardCheck className="size-4" />
                    {t("landing.ctaTry")}
                  </Link>
                ) : null}
              </div>

              <div className="mt-11 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-5">
                <Stat
                  value={numberFormatter.format(counts.questions)}
                  label={t("landing.statQuestions")}
                />
                <Stat
                  value={numberFormatter.format(counts.modules)}
                  label={t("landing.statModules")}
                />
                <Stat
                  value={numberFormatter.format(TRANSLATION_LANGS.length)}
                  label={t("landing.statLanguages")}
                />
              </div>
            </div>

            <div aria-hidden className="relative mx-auto hidden w-full max-w-[26rem] lg:block">
              <div className="absolute inset-0 translate-x-3 translate-y-3 rounded-[1.25rem] border border-line bg-surface-muted rtl:-translate-x-3" />
              <div className="card relative p-5">
                <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
                  <div className="flex items-center gap-2.5">
                    <span className="grid size-8 place-items-center rounded-lg bg-brand-50 text-accent">
                      <ClipboardCheck className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-ink">{t("nav.exam")}</p>
                      <p className="text-[11px] text-muted">{t("landing.featureExamTitle")}</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-semibold text-accent">
                    {t("landing.badge")}
                  </span>
                </div>

                <div className="space-y-4 pt-4">
                  {previewRows.map((row) => (
                    <div key={row.label}>
                      <div className="mb-1.5 flex items-center justify-between gap-3 text-xs">
                        <span className="truncate font-medium text-ink-soft">{row.label}</span>
                        <span className="font-semibold tabular-nums text-muted">{row.value}%</span>
                      </div>
                      <Progress value={row.value} />
                    </div>
                  ))}
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-4">
                  <div className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                      <Flame className="size-3 text-accent" />
                      {t("progress.streak")}
                    </div>
                    <p className="mt-1 font-display text-2xl font-semibold leading-none text-ink">
                      12
                    </p>
                  </div>
                  <div className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5">
                    <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.12em] text-muted">
                      <Target className="size-3 text-accent" />
                      {t("progress.today")}
                    </div>
                    <p className="mt-1 font-display text-2xl font-semibold leading-none text-ink">
                      8<span className="text-sm font-medium text-muted">/10</span>
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="about" className="w-full px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:items-start lg:gap-14">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.15rem]">
                {t("landing.whatTitle")}
              </h2>
              <p className="mt-4 text-pretty leading-relaxed text-ink-soft">{t("landing.whatBody")}</p>
              <LandingCopy lang={lang} />
            </div>

            <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 sm:pt-1">
              {features.map((feature) => (
                <div key={feature.title} className="border-t border-line pt-4">
                  <div className="flex items-center gap-2.5">
                    <feature.icon className="size-[18px] shrink-0 text-accent" strokeWidth={1.75} />
                    <h3 className="text-sm font-bold text-ink">{feature.title}</h3>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed text-muted">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="w-full border-t border-line px-4 py-14 sm:px-6 sm:py-16">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.78fr)_minmax(0,1.22fr)] lg:items-start lg:gap-14">
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-[2.15rem]">
                {t("landing.faqTitle")}
              </h2>
              <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
                {t("landing.disclaimer")}
              </p>
            </div>

            <div className="card divide-y divide-line overflow-hidden">
              {FAQ_ITEMS.map((item) => (
                <details key={item.q} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                    <span>{t(item.q)}</span>
                    <ChevronDown className="size-4 shrink-0 text-muted transition-transform group-open:rotate-180" />
                  </summary>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-soft">{t(item.a)}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section id="sources" className="w-full px-4 pb-16 sm:px-6">
          <div className="card p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-xl">
                <h2 className="font-display text-2xl font-semibold tracking-tight text-ink">
                  {t("landing.sourcesTitle")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">
                  {t("landing.sourcesBody")}
                </p>
              </div>
              <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-brand-200/80 bg-brand-50 text-accent">
                <BookMarked className="size-[18px]" />
              </span>
            </div>

            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {SOURCES.map((source) => (
                <li key={source.href}>
                  <a
                    href={source.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-full items-center gap-2.5 rounded-xl border border-line bg-surface px-3.5 py-3 text-sm font-semibold text-ink-soft transition-colors hover:border-brand-300 hover:bg-surface-muted hover:text-ink"
                  >
                    <ExternalLink className="size-4 shrink-0 text-accent" />
                    <span>{t(source.labelKey)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter pages={pages} />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="font-display text-[1.9rem] font-semibold leading-none tracking-tight text-ink tabular-nums">
        {value}
      </div>
      <div className="mt-2 text-xs font-medium text-muted">{label}</div>
    </div>
  );
}
