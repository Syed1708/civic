"use client";

import Link from "next/link";
import { useLang } from "@/components/language-provider";
import { ALL_PUBLIC_PAGES, type PublicPages } from "@/lib/public-pages";
import { localePath } from "@/lib/seo-locales";

export function SiteFooter({ pages = ALL_PUBLIC_PAGES }: { pages?: PublicPages }) {
  const { t, lang } = useLang();
  return (
    <footer className="mt-12 border-t border-line">
      <div className="mx-auto flex w-full max-w-[1480px] flex-col gap-4 px-4 py-8 text-xs text-muted sm:w-[92%] sm:px-0 md:flex-row md:items-center md:justify-between lg:w-[86%]">
        <p className="font-display text-sm text-ink-soft">{t("landing.disclaimer")}</p>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2">
          {pages.examGuide ? (
            <Link href={localePath(lang, "/examen-civique")} className="font-semibold transition-colors hover:text-ink">
              {t("nav.examGuide")}
            </Link>
          ) : null}
          {pages.answers ? (
            <Link href={localePath(lang, "/reponses")} className="font-semibold transition-colors hover:text-ink">
              {t("nav.answers")}
            </Link>
          ) : null}
          {pages.resources ? (
            <Link href={localePath(lang, "/ressources")} className="font-semibold transition-colors hover:text-ink">
              {t("nav.resources")}
            </Link>
          ) : null}
          {pages.organismes ? (
            <Link href={localePath(lang, "/organismes")} className="font-semibold transition-colors hover:text-ink">
              {t("nav.organisations")}
            </Link>
          ) : null}
          {pages.changelog ? (
            <Link href={localePath(lang, "/changelog")} className="font-semibold transition-colors hover:text-ink">
              {t("nav.changelog")}
            </Link>
          ) : null}
          {pages.about ? (
            <Link href={localePath(lang, "/a-propos")} className="font-semibold transition-colors hover:text-ink">
              {t("nav.about")}
            </Link>
          ) : null}
          <Link href="/legal/mentions-legales" className="font-semibold transition-colors hover:text-ink">
            {t("legal.mentionsLegales")}
          </Link>
          <Link href="/legal/cgv" className="font-semibold transition-colors hover:text-ink">
            {t("legal.cgv")}
          </Link>
          <Link href="/legal/confidentialite" className="font-semibold transition-colors hover:text-ink">
            {t("legal.confidentialite")}
          </Link>
          <span className="font-display text-sm">Civic · 2026</span>
        </nav>
      </div>
    </footer>
  );
}
