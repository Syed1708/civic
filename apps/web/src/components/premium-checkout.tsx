"use client";

import { useState } from "react";
import Link from "next/link";
import { CreditCard, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useLang } from "@/components/language-provider";
import { localizeApiError } from "@/lib/api-errors";
import { formatPremiumPrice } from "@/lib/premium-shared";

export function PremiumCheckout({ renew }: { renew: boolean }) {
  const { lang, t } = useLang();
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [waiveWithdrawal, setWaiveWithdrawal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const price = formatPremiumPrice(lang);

  async function pay() {
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ acceptTerms, waiveWithdrawal }),
      });
      const data = (await response.json()) as { url?: string; error?: string };
      if (!response.ok || !data.url) {
        throw new Error(localizeApiError(data.error, t) || t("common.error"));
      }
      window.location.href = data.url;
    } catch (err) {
      setError(err instanceof Error ? err.message : t("common.error"));
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <label className="flex items-start gap-2 text-xs leading-relaxed text-ink">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-brand-700"
          checked={acceptTerms}
          onChange={(event) => setAcceptTerms(event.target.checked)}
        />
        <span>
          {t("premium.checkoutTerms")}{" "}
          <Link href="/legal/cgv" className="font-bold text-brand-700 underline">
            {t("premium.termsLink")}
          </Link>{" "}
          ·{" "}
          <Link href="/legal/confidentialite" className="font-bold text-brand-700 underline">
            {t("premium.privacyLink")}
          </Link>
        </span>
      </label>

      <label className="flex items-start gap-2 text-xs leading-relaxed text-ink">
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-brand-700"
          checked={waiveWithdrawal}
          onChange={(event) => setWaiveWithdrawal(event.target.checked)}
        />
        <span>{t("premium.checkoutWithdrawal")}</span>
      </label>

      {error ? <p className="text-xs font-semibold text-bad-700">{error}</p> : null}

      <Button
        type="button"
        onClick={pay}
        disabled={busy || !acceptTerms || !waiveWithdrawal}
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <CreditCard className="size-4" />}
        {renew ? t("premium.renewCta", { price }) : t("premium.payCta", { price })}
      </Button>
      <p className="text-[11px] leading-relaxed text-muted">{t("premium.checkoutNote")}</p>
    </div>
  );
}
