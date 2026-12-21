import Link from "next/link";
import type { Lang } from "@civic/core";
import { getT } from "@/lib/i18n";
import { localePath } from "@/lib/seo-locales";

export function PublicFooter({ lang }: { lang: Lang }) {
  const t = getT(lang);

  return (
    <footer className="mt-10 border-t border-line bg-white">
      <div className="flex w-full flex-col gap-3 px-4 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>{t("landing.disclaimer")}</p>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <Link href={localePath(lang, "/examen-civique")} className="font-semibold hover:text-ink">
            {t("nav.examGuide")}
          </Link>
          <Link href={localePath(lang, "/reponses")} className="font-semibold hover:text-ink">
            {t("nav.answers")}
          </Link>
          <Link href={localePath(lang, "/ressources")} className="font-semibold hover:text-ink">
            {t("nav.resources")}
          </Link>
          <Link href={localePath(lang, "/organismes")} className="font-semibold hover:text-ink">
            {t("nav.organisations")}
          </Link>
          <Link href={localePath(lang, "/changelog")} className="font-semibold hover:text-ink">
            {t("nav.changelog")}
          </Link>
          <Link href={localePath(lang, "/a-propos")} className="font-semibold hover:text-ink">
            {t("nav.about")}
          </Link>
          <Link href="/legal/mentions-legales" className="font-semibold hover:text-ink">
            {t("legal.mentionsLegales")}
          </Link>
          <Link href="/legal/cgv" className="font-semibold hover:text-ink">
            {t("legal.cgv")}
          </Link>
          <Link href="/legal/confidentialite" className="font-semibold hover:text-ink">
            {t("legal.confidentialite")}
          </Link>
          <span>Civic · 2026</span>
        </nav>
      </div>
    </footer>
  );
}
