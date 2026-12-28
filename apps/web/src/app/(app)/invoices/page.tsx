import Link from "next/link";
import { ChevronLeft, ChevronRight, Download, ExternalLink, Receipt } from "lucide-react";
import { prisma } from "@civic/db";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { isStripeConfigured } from "@/lib/stripe";
import { ensurePaymentInvoice } from "@/lib/billing";
import { formatMoney } from "@/lib/billing-shared";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { PageHeader } from "@/components/page-header";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { cn } from "@/lib/utils";

const PAGE_SIZE = 25;

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("invoices.title") };
}

export default async function InvoicesPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);
  const dateFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const params = await searchParams;
  const currentPage = Math.max(1, Number(params.page) || 1);
  const total = await prisma.payment.count({ where: { userId: session.user.id } });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  let payments = await prisma.payment.findMany({
    where: { userId: session.user.id },
    orderBy: { createdAt: "desc" },
    skip: (safePage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  if (isStripeConfigured()) {
    const missing = payments
      .filter(
        (payment) =>
          (payment.status === "paid" || payment.status === "refunded") &&
          !(payment.invoiceHostedUrl && payment.invoicePdfUrl),
      )
      .slice(0, 10);
    if (missing.length > 0) {
      const synced = await Promise.all(
        missing.map((payment) => ensurePaymentInvoice(payment.id).catch(() => null)),
      );
      const byId = new Map(synced.filter(Boolean).map((payment) => [payment!.id, payment!]));
      payments = payments.map((payment) => byId.get(payment.id) ?? payment);
    }
  }

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<Receipt className="size-5" />}
        title={t("invoices.title")}
        subtitle={t("invoices.subtitle")}
        actions={
          <Link
            href="/premium"
            className="inline-flex h-10 items-center rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
          >
            {t("nav.premium")}
          </Link>
        }
      />

      {total === 0 ? (
        <section className="card p-8 text-center">
          <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-brand-50 text-accent">
            <Receipt className="size-5" />
          </span>
          <p className="mt-4 text-sm font-bold text-ink">{t("invoices.emptyTitle")}</p>
          <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-muted">
            {t("invoices.emptyBody")}
          </p>
          <Link
            href="/premium"
            className="mt-4 inline-flex h-10 items-center rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
          >
            {t("premium.title")}
          </Link>
        </section>
      ) : (
        <section className="card overflow-hidden">
          <ul className="divide-y divide-line">
            {payments.map((payment) => {
              const invoiceReady = Boolean(payment.invoiceHostedUrl || payment.invoicePdfUrl);
              return (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-4 transition-colors hover:bg-surface-muted/60"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                    <Receipt className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-ink">
                        {payment.invoiceNumber
                          ? t("invoices.numberValue", { number: payment.invoiceNumber })
                          : t("invoices.numberPending")}
                      </p>
                      <PaymentStatusBadge status={payment.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {t("invoices.planQuarterly")} · {dateFormatter.format(payment.createdAt)}
                    </p>
                    {payment.customerEmail ? (
                      <p className="mt-0.5 truncate text-[11px] text-muted">
                        {payment.customerEmail}
                      </p>
                    ) : null}
                  </div>
                  <div className="text-end">
                    <p className="text-sm font-extrabold tabular-nums text-ink">
                      {formatMoney(payment.amountCents, payment.currency, lang)}
                    </p>
                    <div className="mt-1.5 flex flex-wrap items-center justify-end gap-1.5">
                      {invoiceReady ? (
                        <>
                          <a
                            href={`/api/billing/invoices/${payment.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-[11px] font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                          >
                            <ExternalLink className="size-3.5" />
                            {t("invoices.view")}
                          </a>
                          {payment.invoicePdfUrl ? (
                            <a
                              href={`/api/billing/invoices/${payment.id}?format=pdf`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-[11px] font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                            >
                              <Download className="size-3.5" />
                              {t("invoices.downloadPdf")}
                            </a>
                          ) : null}
                        </>
                      ) : payment.status === "paid" ? (
                        <span className="text-[11px] font-semibold text-muted">
                          {t("invoices.generating")}
                        </span>
                      ) : payment.status === "pending" ? (
                        <span className="text-[11px] font-semibold text-muted">
                          {t("invoices.pendingNote")}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {totalPages > 1 ? (
        <div className="flex items-center justify-between gap-3 text-xs font-semibold text-muted">
          <span>
            {t("invoices.pageSummary", {
              page: safePage,
              pages: totalPages,
              total,
            })}
          </span>
          <div className="flex items-center gap-1">
            <Link
              href={`/invoices?page=${Math.max(1, safePage - 1)}`}
              aria-label={t("common.back")}
              aria-disabled={safePage <= 1}
              className={cn(
                "grid size-8 place-items-center rounded-lg border border-line bg-surface hover:border-brand-300 hover:text-ink",
                safePage <= 1 && "pointer-events-none opacity-40",
              )}
            >
              <ChevronLeft className="size-4" />
            </Link>
            <Link
              href={`/invoices?page=${Math.min(totalPages, safePage + 1)}`}
              aria-label={t("common.next")}
              aria-disabled={safePage >= totalPages}
              className={cn(
                "grid size-8 place-items-center rounded-lg border border-line bg-surface hover:border-brand-300 hover:text-ink",
                safePage >= totalPages && "pointer-events-none opacity-40",
              )}
            >
              <ChevronRight className="size-4" />
            </Link>
          </div>
        </div>
      ) : null}

      <p className="text-xs leading-relaxed text-muted">{t("invoices.footnote")}</p>
    </div>
  );
}
