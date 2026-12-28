import Link from "next/link";
import { Check, Crown, Lock, Receipt } from "lucide-react";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getPremiumStatus } from "@/lib/access";
import { formatPremiumPrice } from "@/lib/premium-shared";
import { isStripeCheckoutEnabled } from "@/lib/stripe";
import { syncCheckoutSession } from "@/lib/billing";
import { PageHeader } from "@/components/page-header";
import { Badge } from "@/components/ui/badge";
import { AccessRequestSection } from "@/components/access-request-section";
import { PremiumCheckout } from "@/components/premium-checkout";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("premium.title") };
}

export default async function PremiumPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string; session_id?: string }>;
}) {
  const session = await getSession();
  const lang = await getLang();
  const t = getT(lang);
  const price = formatPremiumPrice(lang);
  const query = await searchParams;
  const stripeReady = isStripeCheckoutEnabled();

  let checkoutState: "success" | "pending" | "cancelled" | null = null;
  if (query.checkout === "cancelled") checkoutState = "cancelled";
  if (query.checkout === "success") {
    checkoutState = "pending";
    if (session?.user && query.session_id && stripeReady) {
      try {
        const synced = await syncCheckoutSession(query.session_id, session.user.id);
        if (synced.confirmed) checkoutState = "success";
      } catch (error) {
        console.error("Checkout sync error", error);
      }
    }
  }

  const status = session?.user ? await getPremiumStatus(session.user.id) : null;
  const latestRequest = session?.user
    ? await prisma.accessRequest.findFirst({
        where: { userId: session.user.id },
        orderBy: { createdAt: "desc" },
      })
    : null;
  const localeTag =
    lang === "bn" ? "bn-BD" : lang === "ar" ? "ar" : lang === "ps" ? "ps-AF" : lang === "en" ? "en-GB" : "fr-FR";
  const expiryLabel = status?.expiresAt
    ? new Intl.DateTimeFormat(localeTag, { day: "numeric", month: "long", year: "numeric" }).format(
        status.expiresAt,
      )
    : "";

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<Crown className="size-5" />}
        title={t("premium.title")}
        subtitle={t("premium.subtitle")}
      />

      {checkoutState === "success" ? (
        <div className="card border-ok-200 bg-ok-50/60 p-4 text-sm text-ok-900">
          <p className="font-bold">{t("premium.successTitle")}</p>
          <p className="mt-1">
            {status?.active
              ? status.unlimited
                ? t("premium.statusUnlimited")
                : t("premium.statusActive", { date: expiryLabel })
              : t("premium.checkoutProcessing")}
          </p>
        </div>
      ) : checkoutState === "pending" ? (
        <div className="card border-amber-200 bg-amber-50/60 p-4 text-sm text-amber-900">
          <p className="font-bold">{t("premium.pendingTitle")}</p>
          <p className="mt-1">{t("premium.pendingBody")}</p>
        </div>
      ) : checkoutState === "cancelled" ? (
        <div className="card p-4 text-sm text-muted">{t("premium.cancelledBody")}</div>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="card p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold tracking-tight text-ink">
                {t("premium.planName")}
              </h2>
              <p className="mt-1 text-xs font-semibold text-muted">{t("premium.planNote")}</p>
            </div>
            <Badge tone="brand" className="px-3 py-1 text-sm">
              {price}
            </Badge>
          </div>

          <ul className="mt-5 space-y-2.5 text-sm text-ink">
            {[t("premium.featureAll"), t("premium.featureExam"), t("premium.featureReview")].map(
              (line) => (
                <li key={line} className="flex items-start gap-2">
                  <Check className="mt-0.5 size-4 shrink-0 text-ok-700" />
                  <span>{line}</span>
                </li>
              ),
            )}
          </ul>

          <div className="mt-6 border-t border-line pt-5">
            {!session?.user ? (
              <Link
                href="/login"
                className="inline-flex h-11 items-center justify-center rounded-xl bg-brand-700 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-800"
              >
                {t("premium.loginCta")}
              </Link>
            ) : (
              <div className="space-y-4">
                {status?.active ? (
                  <div>
                    <p className="text-sm font-bold text-ok-700">
                      {status.unlimited
                        ? t("premium.statusUnlimited")
                        : t("premium.statusActive", { date: expiryLabel })}
                    </p>
                    <p className="mt-1 text-xs text-muted">{t("premium.renewHint")}</p>
                  </div>
                ) : (
                  <p className="text-sm font-semibold text-muted">{t("premium.statusFree")}</p>
                )}
                {stripeReady ? (
                  <PremiumCheckout renew={Boolean(status?.active)} />
                ) : (
                  <p className="rounded-xl border border-amber-200 bg-amber-50/60 p-3 text-xs font-semibold text-amber-800">
                    {t("premium.paymentUnavailable")}
                  </p>
                )}
              </div>
            )}
          </div>
        </section>

        <section className="card p-6">
          <div className="flex items-center gap-2 text-sm font-bold text-ink">
            <Lock className="size-4 text-brand-700" />
            {t("premium.freeTitle")}
          </div>
          <p className="mt-2 text-sm leading-relaxed text-muted">{t("premium.freeBody")}</p>
        </section>
      </div>

      {session?.user ? (
        <section className="card flex flex-wrap items-center justify-between gap-3 p-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700">
              <Receipt className="size-4" />
            </span>
            <div>
              <p className="text-sm font-bold text-ink">{t("invoices.title")}</p>
              <p className="mt-0.5 text-xs text-muted">{t("invoices.shortHint")}</p>
            </div>
          </div>
          <Link
            href="/invoices"
            className="inline-flex h-9 items-center rounded-lg border border-line bg-white px-3 text-xs font-bold text-ink hover:border-brand-300"
          >
            {t("invoices.open")}
          </Link>
        </section>
      ) : null}

      {session?.user && !status?.active ? (
        <AccessRequestSection
          latestRequest={
            latestRequest
              ? {
                  id: latestRequest.id,
                  status: latestRequest.status,
                  message: latestRequest.message,
                  adminNote: latestRequest.adminNote,
                  createdAt: latestRequest.createdAt.toISOString(),
                }
              : null
          }
        />
      ) : null}
    </div>
  );
}
