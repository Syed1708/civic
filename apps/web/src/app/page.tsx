import Link from "next/link";
import { ClipboardCheck, Globe2, Layers, LineChart, Timer, ShieldCheck } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { LandingCopy } from "@/components/landing-copy";
import { getT } from "@/lib/i18n";
import { getLang } from "@/lib/lang";
import { getSession } from "@/lib/session";

export default async function HomePage() {
  const lang = await getLang();
  const t = getT(lang);
  const session = await getSession();

  const features = [
    { icon: Layers, title: t("landing.featureModulesTitle"), body: t("landing.featureModulesBody") },
    { icon: Timer, title: t("landing.featureExamTitle"), body: t("landing.featureExamBody") },
    { icon: Globe2, title: t("landing.featureLanguagesTitle"), body: t("landing.featureLanguagesBody") },
    { icon: LineChart, title: t("landing.featureProgressTitle"), body: t("landing.featureProgressBody") },
  ];

  return (
    <div className="mx-auto min-h-dvh w-full sm:w-[90%] lg:w-[85%]">
      <SiteHeader
        user={session?.user ? { name: session.user.name, email: session.user.email, role: (session.user as { role?: string }).role } : null}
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
                <Stat value="38+" label={t("landing.statQuestions")} />
                <Stat value="5" label={t("landing.statModules")} />
                <Stat value="4" label={t("landing.statLanguages")} />
              </div>
            </div>
          </div>
        </section>

        <section className="w-full px-4 py-14 sm:px-6">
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
      </main>

      <footer className="border-t border-line bg-white">
        <div className="flex w-full flex-col gap-2 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-muted">{t("landing.disclaimer")}</p>
          <p className="text-xs text-muted">Civic · 2026</p>
        </div>
      </footer>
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
