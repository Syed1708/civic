import type { Metadata } from "next";
import Link from "next/link";
import {
  BookMarked,
  ChevronDown,
  ClipboardCheck,
  ExternalLink,
  Globe2,
  HelpCircle,
  Layers,
  LineChart,
  ShieldCheck,
  Timer,
} from "lucide-react";
import { TRANSLATION_LANGS } from "@civic/core";
import type { TranslationKey } from "@civic/i18n";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LandingCopy } from "@/components/landing-copy";
import { getT } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getSession } from "@/lib/session";
import { getLandingCounts } from "@/lib/content";
import { INTL_LOCALES } from "@/lib/premium-shared";

const FAQ_ITEMS: { q: TranslationKey; a: TranslationKey }[] = [
  { q: "landing.faqWhoQ", a: "landing.faqWhoA" },
  { q: "landing.faqFormatQ", a: "landing.faqFormatA" },
  { q: "landing.faqSameQ", a: "landing.faqSameA" },
  { q: "landing.faqRulesQ", a: "landing.faqRulesA" },
  { q: "landing.faqWhereQ", a: "landing.faqWhereA" },
];

const SOURCES: { labelKey: TranslationKey; href: string }[] = [
  {
    labelKey: "landing.sourceExam",
    href: "https://formation-civique.interieur.gouv.fr/examen-civique/",
  },
  {
    labelKey: "landing.sourceNaturalisation",
    href: "https://www.immigration.interieur.gouv.fr/Integration-et-Acces-a-la-nationalite/La-nationalite-francaise/Les-procedures-d-acces-a-la-nationalite-francaise",
  },
  {
    labelKey: "landing.sourceServicePublic",
    href: "https://www.service-public.fr/particuliers/vosdroits/F39426",
  },
  {
    labelKey: "landing.sourceRegister",
    href: "https://www.lefrancaisdesaffaires.fr/candidat/examen-civique/inscription/",
  },
];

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
  const session = await getSession();
  const counts = await getLandingCounts();
  const numberFormatter = new Intl.NumberFormat(INTL_LOCALES[lang]);

  const features = [
    { icon: Layers, title: t("landing.featureModulesTitle"), body: t("landing.featureModulesBody") },
    { icon: Timer, title: t("landing.featureExamTitle"), body: t("landing.featureExamBody") },
    { icon: Globe2, title: t("landing.featureLanguagesTitle"), body: t("landing.featureLanguagesBody") },
    { icon: LineChart, title: t("landing.featureProgressTitle"), body: t("landing.featureProgressBody") },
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
      />

      <main>
        <section className="relative overflow-hidden border-b border-line">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 [background:radial-gradient(60%_60%_at_80%_-10%,var(--color-brand-100),transparent_70%),radial-gradient(45%_45%_at_10%_10%,#eef2ff,transparent_70%)]"
          />
          <div className="relative w-full px-4 pt-14 pb-16 sm:px-6 sm:pt-20">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-brand-200 bg-white/80 px-3 py-1 text-xs font-bold tracking-wide text-brand-800 uppercase">
                <ShieldCheck className="size-3.5" />
                {t("landing.badge")}
              </span>

              <h1 className="mt-5 text-balance text-4xl font-extrabold leading-[1.1] tracking-tight text-ink sm:text-5xl">
                {t("landing.title")}
              </h1>

              <p className="mt-4 max-w-2xl text-pretty text-base leading-relaxed text-ink-soft sm:text-lg">
                {t("landing.subtitle")}
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/register"
                  className="inline-flex h-12 items-center rounded-xl bg-brand-700 px-6 text-sm font-bold text-white shadow-sm transition-colors hover:bg-brand-800"
                >
                  {t("landing.ctaStart")}
                </Link>
                <Link
                  href="/exam"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-line bg-white px-5 text-sm font-bold text-ink transition-colors hover:border-brand-300"
                >
                  <ClipboardCheck className="size-4" />
                  {t("landing.ctaTry")}
                </Link>
              </div>

              <div className="mt-10 grid max-w-xl grid-cols-3 gap-4">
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
          </div>
        </section>

        <section id="about" className="w-full px-4 py-14 sm:px-6">
          <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-start">
            <div>
              <h2 className="text-2xl font-extrabold tracking-tight text-ink">
                {t("landing.whatTitle")}
              </h2>
              <p className="mt-3 text-pretty leading-relaxed text-ink-soft">{t("landing.whatBody")}</p>
              <LandingCopy lang={lang} />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              {features.map((feature) => (
                <div key={feature.title} className="card lift p-5">
                  <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700">
                    <feature.icon className="size-5" />
                  </span>
                  <h3 className="mt-3.5 text-sm font-bold text-ink">{feature.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted">{feature.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section id="faq" className="w-full border-t border-line px-4 py-14 sm:px-6">
          <div className="grid gap-8 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-start">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <HelpCircle className="size-5" />
              </span>
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight text-ink">
                  {t("landing.faqTitle")}
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-muted">{t("landing.disclaimer")}</p>
              </div>
            </div>

            <div className="card divide-y divide-line overflow-hidden">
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
          </div>
        </section>

        <section id="sources" className="w-full px-4 pb-16 sm:px-6">
          <div className="card p-5 sm:p-6">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
                <BookMarked className="size-5" />
              </span>
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-ink">
                  {t("landing.sourcesTitle")}
                </h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">
                  {t("landing.sourcesBody")}
                </p>
              </div>
            </div>

            <ul className="mt-5 grid gap-2.5 sm:grid-cols-2">
              {SOURCES.map((source) => (
                <li key={source.href}>
                  <a
                    href={source.href}
                    target="_blank"
                    rel="noreferrer"
                    className="flex h-full items-center gap-2.5 rounded-xl border border-line bg-white px-3.5 py-3 text-sm font-semibold text-ink-soft transition-colors hover:border-brand-300 hover:text-ink"
                  >
                    <ExternalLink className="size-4 shrink-0 text-brand-700" />
                    <span>{t(source.labelKey)}</span>
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <div className="text-2xl font-extrabold tracking-tight text-brand-700">{value}</div>
      <div className="mt-0.5 text-xs font-semibold text-muted">{label}</div>
    </div>
  );
}
