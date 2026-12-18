"use client";

import Link from "next/link";
import { useLang } from "@/components/language-provider";

export function SiteFooter() {
  const { t } = useLang();
  return (
    <footer className="mt-10 border-t border-line bg-white">
      <div className="flex w-full flex-col gap-3 px-4 py-8 text-xs text-muted sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <p>{t("landing.disclaimer")}</p>
        <nav className="flex flex-wrap items-center gap-x-4 gap-y-2">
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
