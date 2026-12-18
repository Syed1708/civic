"use client";

import Link from "next/link";
import { Crown, Lock } from "lucide-react";
import { useLang } from "@/components/language-provider";
import { formatPremiumPrice } from "@/lib/premium-shared";

export function PremiumLock({
  title,
  description,
}: {
  title?: string;
  description?: string;
}) {
  const { lang, t } = useLang();
  return (
    <section className="card overflow-hidden">
      <div className="flex flex-col items-center px-6 py-12 text-center">
        <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-700">
          <Lock className="size-6" />
        </span>
        <h2 className="mt-4 text-xl font-extrabold tracking-tight text-ink">
          {title ?? t("premium.lockedTitle")}
        </h2>
        <p className="mt-2 max-w-lg text-sm leading-relaxed text-muted">
          {description ?? t("premium.lockedBody")}
        </p>
        <Link
          href="/premium"
          className="mt-6 inline-flex h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-800"
        >
          <Crown className="size-4" />
          {t("premium.cta")}
        </Link>
        <p className="mt-3 text-xs font-semibold text-muted">
          {t("premium.priceInline", { price: formatPremiumPrice(lang) })}
        </p>
      </div>
    </section>
  );
}
