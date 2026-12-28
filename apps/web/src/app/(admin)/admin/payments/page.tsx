import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  RotateCcw,
  Search,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { prisma, type Prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { activePremiumWhere, summarizeEntitlementRows } from "@/lib/access";
import {
  PAYMENT_STATUSES,
  formatMoney,
  isPaymentStatus,
  paymentStatusKey,
} from "@/lib/billing-shared";
import { isStripeConfigured } from "@/lib/stripe";
import { ensurePaymentInvoice } from "@/lib/billing";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/page-header";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.nav.payments") };
}

const PAGE_SIZE = 25;

function initials(name: string | null, email: string) {
  const source = (name || email).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default async function AdminPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{
    view?: string;
    filter?: string;
    status?: string;
    q?: string;
    page?: string;
  }>;
}) {
  const session = await requireAdmin();
  const actorRole = (session.user as { role?: string }).role;
  if (actorRole !== "ADMIN") redirect("/admin");

  const lang = await getLang();
  const t = getT(lang);
  const dateFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
  const dateTimeFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const view = params.view === "payments" ? "payments" : "premium";
  const premiumFilter =
    params.filter === "all" || params.filter === "expired" ? params.filter : "active";
  const statusFilter =
    params.status && isPaymentStatus(params.status) ? params.status : "";
  const currentPage = Math.max(1, Number(params.page) || 1);
  const now = new Date();
  const premiumWhereClause = activePremiumWhere(now);

  const planLabel = (plan: string) =>
    plan === "PREMIUM_QUARTERLY"
      ? t("admin.planQuarterly")
      : plan === "PREMIUM_LIFETIME"
        ? t("admin.planLifetime")
        : plan;

  const [activePremiumUsers, totalPremiumUsers, paymentGroups, manualActiveGrants] =
    await Promise.all([
      prisma.user.count({ where: { entitlements: { some: premiumWhereClause } } }),
      prisma.user.count({
        where: { entitlements: { some: { plan: { not: "FREE" } } } },
      }),
      prisma.payment.groupBy({
        by: ["status"],
        _count: { _all: true },
        _sum: { amountCents: true },
      }),
      prisma.entitlement.count({
        where: { ...premiumWhereClause, provider: "manual" },
      }),
    ]);

  const paymentCounts: Record<string, number> = {};
  const paymentSums: Record<string, number> = {};
  let totalPayments = 0;
  for (const row of paymentGroups) {
    paymentCounts[row.status] = row._count._all;
    paymentSums[row.status] = row._sum.amountCents ?? 0;
    totalPayments += row._count._all;
  }
  const paidCount = paymentCounts.paid ?? 0;
  const refundedCount = paymentCounts.refunded ?? 0;
  const pendingCount = paymentCounts.pending ?? 0;
  const expiredCount = paymentCounts.expired ?? 0;
  const failedCount = paymentCounts.failed ?? 0;
  const pastDueCount = pendingCount + expiredCount + failedCount;
  const expiredPremiumUsers = Math.max(0, totalPremiumUsers - activePremiumUsers);

  const data =
    view === "premium"
      ? await (async () => {
          const premiumBase: Prisma.UserWhereInput = q
            ? { OR: [{ name: { contains: q } }, { email: { contains: q } }] }
            : {};
          const premiumWhere: Prisma.UserWhereInput = {
            ...premiumBase,
            ...(premiumFilter === "active"
              ? { entitlements: { some: premiumWhereClause } }
              : premiumFilter === "expired"
                ? {
                    entitlements: {
                      some: { plan: { not: "FREE" } },
                      none: premiumWhereClause,
                    },
                  }
                : { entitlements: { some: { plan: { not: "FREE" } } } }),
          };
          const total = await prisma.user.count({ where: premiumWhere });
          const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
          const safePage = Math.min(currentPage, totalPages);
          const rows = await prisma.user.findMany({
            where: premiumWhere,
            orderBy: { createdAt: "desc" },
            skip: (safePage - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            include: {
              entitlements: { orderBy: { createdAt: "desc" } },
              payments: { orderBy: { createdAt: "desc" }, take: 1 },
              sessions: {
                orderBy: { createdAt: "desc" },
                take: 1,
                select: { createdAt: true },
              },
            },
          });
          return { kind: "premium" as const, rows, total, totalPages, safePage };
        })()
      : await (async () => {
          const paymentWhere: Prisma.PaymentWhereInput = {
            ...(statusFilter ? { status: statusFilter } : {}),
            ...(q
              ? {
                  OR: [
                    { customerEmail: { contains: q } },
                    { invoiceNumber: { contains: q } },
                    { providerRef: { contains: q } },
                    { providerPaymentRef: { contains: q } },
                    { user: { name: { contains: q } } },
                    { user: { email: { contains: q } } },
                  ],
                }
              : {}),
          };
          const total = await prisma.payment.count({ where: paymentWhere });
          const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
          const safePage = Math.min(currentPage, totalPages);
          let rows = await prisma.payment.findMany({
            where: paymentWhere,
            orderBy: { createdAt: "desc" },
            skip: (safePage - 1) * PAGE_SIZE,
            take: PAGE_SIZE,
            include: { user: { select: { id: true, name: true, email: true } } },
          });

          if (isStripeConfigured()) {
            const missing = rows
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
              const byId = new Map(
                synced.filter(Boolean).map((payment) => [payment!.id, payment!]),
              );
              rows = rows.map((payment) => {
                const next = byId.get(payment.id);
                return next ? { ...payment, ...next } : payment;
              });
            }
          }

          return { kind: "payments" as const, rows, total, totalPages, safePage };
        })();

  const stats = [
    {
      label: t("admin.activePremiumUsers"),
      value: String(activePremiumUsers),
      meta: t("admin.premiumUsersMeta", { total: totalPremiumUsers }),
      icon: Crown,
      tone: "bg-ok-50 text-ok-700",
    },
    {
      label: t("admin.totalCollected"),
      value: formatMoney(paymentSums.paid ?? 0, "EUR", lang),
      meta: t("admin.paymentsCount", { count: paidCount }),
      icon: Wallet,
      tone: "bg-brand-50 text-accent",
    },
    {
      label: t("admin.totalRefunded"),
      value: formatMoney(paymentSums.refunded ?? 0, "EUR", lang),
      meta: t("admin.refundsCount", { count: refundedCount }),
      icon: RotateCcw,
      tone: "bg-surface-strong text-ink-soft",
    },
    {
      label: t("admin.paymentsPendingFailed"),
      value: String(pastDueCount),
      meta: t("admin.paymentsPendingBreakdown", {
        pending: pendingCount,
        failed: failedCount,
        expired: expiredCount,
      }),
      icon: Clock,
      tone: "bg-warn-50 text-warn-700",
    },
    {
      label: t("admin.manualGrants"),
      value: String(manualActiveGrants),
      meta: t("admin.manualGrantsMeta"),
      icon: ShieldCheck,
      tone: "bg-brand-50 text-accent",
    },
  ];

  const tabHref = (nextView: "premium" | "payments") => {
    const query = new URLSearchParams({ view: nextView });
    if (q) query.set("q", q);
    if (nextView === "premium" && premiumFilter !== "active") query.set("filter", premiumFilter);
    if (nextView === "payments" && statusFilter) query.set("status", statusFilter);
    return `/admin/payments?${query.toString()}`;
  };
  const premiumFilterHref = (nextFilter: string) => {
    const query = new URLSearchParams({ view: "premium" });
    if (nextFilter !== "active") query.set("filter", nextFilter);
    if (q) query.set("q", q);
    return `/admin/payments?${query.toString()}`;
  };
  const premiumPageHref = (pageNumber: number) => {
    const query = new URLSearchParams({ view: "premium" });
    if (premiumFilter !== "active") query.set("filter", premiumFilter);
    if (q) query.set("q", q);
    if (pageNumber > 1) query.set("page", String(pageNumber));
    return `/admin/payments?${query.toString()}`;
  };
  const paymentsPageHref = (pageNumber: number) => {
    const query = new URLSearchParams({ view: "payments" });
    if (statusFilter) query.set("status", statusFilter);
    if (q) query.set("q", q);
    if (pageNumber > 1) query.set("page", String(pageNumber));
    return `/admin/payments?${query.toString()}`;
  };

  const premiumFilters = [
    { value: "active", labelKey: "admin.premiumFilterActive" as const, count: activePremiumUsers },
    { value: "expired", labelKey: "admin.premiumFilterExpired" as const, count: expiredPremiumUsers },
    { value: "all", labelKey: "admin.premiumFilterAll" as const, count: totalPremiumUsers },
  ];

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<CreditCard className="size-5" />}
        title={t("admin.nav.payments")}
        subtitle={t("admin.paymentsSubtitle")}
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-3 p-4">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", stat.tone)}>
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {stat.label}
                </p>
                <p className="mt-0.5 truncate text-xl font-extrabold tracking-tight text-ink">
                  {stat.value}
                </p>
                <p className="mt-0.5 truncate text-[11px] font-semibold text-muted">{stat.meta}</p>
              </div>
            </div>
          );
        })}
      </section>

      <div className="flex flex-wrap gap-1.5">
        <Link
          href={tabHref("premium")}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors",
            view === "premium"
              ? "bg-primary text-white"
              : "border border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
          )}
        >
          {t("admin.tabPremiumUsers")}
          <span
            className={cn(
              "rounded-full px-1.5 text-[10px] font-bold",
              view === "premium" ? "bg-surface/20 text-white" : "bg-surface-strong text-muted",
            )}
          >
            {totalPremiumUsers}
          </span>
        </Link>
        <Link
          href={tabHref("payments")}
          className={cn(
            "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors",
            view === "payments"
              ? "bg-primary text-white"
              : "border border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
          )}
        >
          {t("admin.tabPayments")}
          <span
            className={cn(
              "rounded-full px-1.5 text-[10px] font-bold",
              view === "payments" ? "bg-surface/20 text-white" : "bg-surface-strong text-muted",
            )}
          >
            {totalPayments}
          </span>
        </Link>
      </div>

      {data.kind === "premium" ? (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3.5">
            <div className="flex flex-wrap gap-1.5">
              {premiumFilters.map((filter) => {
                const active = premiumFilter === filter.value;
                return (
                  <Link
                    key={filter.value}
                    href={premiumFilterHref(filter.value)}
                    className={cn(
                      "inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-bold transition-colors",
                      active
                        ? "bg-primary text-white"
                        : "border border-line bg-surface text-muted hover:border-brand-300 hover:text-ink",
                    )}
                  >
                    {t(filter.labelKey)}
                    <span
                      className={cn(
                        "rounded-full px-1.5 text-[10px] font-bold",
                        active ? "bg-surface/20 text-white" : "bg-surface-strong text-muted",
                      )}
                    >
                      {filter.count}
                    </span>
                  </Link>
                );
              })}
            </div>

            <form action="/admin/payments" className="ml-auto flex flex-wrap items-center gap-2">
              <input type="hidden" name="view" value="premium" />
              {premiumFilter !== "active" ? (
                <input type="hidden" name="filter" value={premiumFilter} />
              ) : null}
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <Input
                  name="q"
                  defaultValue={q}
                  placeholder={t("admin.searchUsersPlaceholder")}
                  className="h-9 w-56 pl-9 text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-xs font-bold text-white hover:bg-primary-hover"
              >
                {t("common.search")}
              </button>
              {q ? (
                <Link
                  href={premiumFilterHref(premiumFilter)}
                  className="text-xs font-bold text-muted hover:text-ink"
                >
                  {t("common.reset")}
                </Link>
              ) : null}
            </form>
          </div>

          {data.rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              {t("admin.noPremiumUsersFound")}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {data.rows.map((u) => {
                const summary = summarizeEntitlementRows(u.entitlements, now);
                const latest =
                  u.entitlements.find(
                    (ent) =>
                      ent.status === "active" &&
                      (ent.currentPeriodEnd === null || ent.currentPeriodEnd > now),
                  ) ?? u.entitlements[0];
                const lastLogin = u.lastLoginAt ?? u.sessions[0]?.createdAt ?? null;
                const lastPayment = u.payments[0];
                const badgeLabel = summary.active
                  ? summary.unlimited
                    ? t("admin.premiumUnlimited")
                    : t("admin.premiumUntil", {
                        date: summary.expiresAt ? dateFormatter.format(summary.expiresAt) : "—",
                      })
                  : latest?.status === "revoked"
                    ? t("admin.entitlementRevoked")
                    : t("admin.entitlementExpired");
                const badgeTone = summary.active
                  ? "ok"
                  : latest?.status === "revoked"
                    ? "bad"
                    : "neutral";
                return (
                  <li
                    key={u.id}
                    className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-muted/60"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-extrabold uppercase text-accent ring-1 ring-accent/20">
                      {initials(u.name, u.email)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/users/${u.id}`}
                          className="truncate text-sm font-bold text-ink hover:text-accent hover:underline"
                        >
                          {u.name || t("admin.unnamed")}
                        </Link>
                        <Badge tone={badgeTone} className="px-2 py-0 text-[10px]">
                          {badgeLabel}
                        </Badge>
                        {latest ? (
                          <Badge tone="neutral" className="px-2 py-0 text-[10px]">
                            {latest.provider === "manual"
                              ? t("admin.sourceManual")
                              : t("admin.sourceStripe")}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="truncate text-xs text-muted">{u.email}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-semibold text-muted">
                        {latest ? <span>{planLabel(latest.plan)}</span> : null}
                        <span>
                          {lastLogin
                            ? t("admin.lastLoginOn", { date: dateTimeFormatter.format(lastLogin) })
                            : t("admin.neverLoggedIn")}
                        </span>
                        {u.entitlements.length > 1 ? (
                          <span>
                            {t("admin.entitlementsCount", { count: u.entitlements.length })}
                          </span>
                        ) : null}
                      </div>
                      {lastPayment ? (
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
                          <span>{t("admin.latestPayment")}</span>
                          <PaymentStatusBadge status={lastPayment.status} />
                          <span className="tabular-nums text-ink-soft">
                            {formatMoney(lastPayment.amountCents, lastPayment.currency, lang)}
                          </span>
                          <span>{dateFormatter.format(lastPayment.createdAt)}</span>
                          {lastPayment.invoiceNumber ? (
                            <span>
                              · {t("invoices.numberValue", { number: lastPayment.invoiceNumber })}
                            </span>
                          ) : null}
                        </div>
                      ) : (
                        <p className="mt-1 text-[11px] font-semibold text-muted">
                          {t("admin.noPaymentRecord")}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {lastPayment &&
                      (lastPayment.invoiceHostedUrl || lastPayment.invoicePdfUrl) ? (
                        <>
                          <a
                            href={`/api/billing/invoices/${lastPayment.id}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-[11px] font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                          >
                            <ExternalLink className="size-3.5" />
                            {t("invoices.view")}
                          </a>
                          {lastPayment.invoicePdfUrl ? (
                            <a
                              href={`/api/billing/invoices/${lastPayment.id}?format=pdf`}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-surface px-2.5 text-[11px] font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                            >
                              <Download className="size-3.5" />
                              {t("invoices.downloadPdf")}
                            </a>
                          ) : null}
                        </>
                      ) : null}
                      <Link
                        href={`/admin/users/${u.id}`}
                        className="inline-flex h-8 items-center rounded-lg border border-line bg-surface px-2.5 text-[11px] font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                      >
                        {t("admin.viewUser")}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {data.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs font-semibold text-muted">
              <span>
                {t("admin.premiumUsersPageSummary", {
                  page: data.safePage,
                  pages: data.totalPages,
                  total: data.total,
                })}
              </span>
              <div className="flex items-center gap-1">
                <Link
                  href={premiumPageHref(Math.max(1, data.safePage - 1))}
                  aria-disabled={data.safePage <= 1}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg border border-line bg-surface hover:border-brand-300 hover:text-ink",
                    data.safePage <= 1 && "pointer-events-none opacity-40",
                  )}
                >
                  <ChevronLeft className="size-4" />
                </Link>
                <Link
                  href={premiumPageHref(Math.min(data.totalPages, data.safePage + 1))}
                  aria-disabled={data.safePage >= data.totalPages}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg border border-line bg-surface hover:border-brand-300 hover:text-ink",
                    data.safePage >= data.totalPages && "pointer-events-none opacity-40",
                  )}
                >
                  <ChevronRight className="size-4" />
                </Link>
              </div>
            </div>
          ) : null}
        </section>
      ) : (
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3.5">
            <form action="/admin/payments" className="flex flex-wrap items-center gap-2">
              <input type="hidden" name="view" value="payments" />
              <Select
                name="status"
                defaultValue={statusFilter}
                aria-label={t("admin.paymentStatusLabel")}
                className="h-9 w-40 text-xs"
              >
                <option value="">{t("admin.allPaymentStatuses")}</option>
                {PAYMENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {t(paymentStatusKey(status))}
                  </option>
                ))}
              </Select>
              <div className="relative">
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
                <Input
                  name="q"
                  defaultValue={q}
                  placeholder={t("admin.searchPaymentsPlaceholder")}
                  className="h-9 w-64 pl-9 text-xs"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-xs font-bold text-white hover:bg-primary-hover"
              >
                {t("common.search")}
              </button>
              {q || statusFilter ? (
                <Link
                  href="/admin/payments?view=payments"
                  className="text-xs font-bold text-muted hover:text-ink"
                >
                  {t("common.reset")}
                </Link>
              ) : null}
            </form>
          </div>

          {data.rows.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted">
              {t("admin.noPaymentsFound")}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {data.rows.map((payment) => {
                const invoiceReady = Boolean(payment.invoiceHostedUrl || payment.invoicePdfUrl);
                return (
                  <li
                    key={payment.id}
                    className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-muted/60"
                  >
                    <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-strong text-xs font-extrabold uppercase text-ink-soft">
                      {initials(payment.user.name, payment.user.email)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Link
                          href={`/admin/users/${payment.user.id}`}
                          className="truncate text-sm font-bold text-ink hover:text-accent hover:underline"
                        >
                          {payment.user.name || t("admin.unnamed")}
                        </Link>
                        <PaymentStatusBadge status={payment.status} />
                        <span className="text-sm font-extrabold tabular-nums text-ink">
                          {formatMoney(payment.amountCents, payment.currency, lang)}
                        </span>
                        <span className="text-xs font-semibold text-muted">
                          {planLabel(payment.plan)}
                        </span>
                      </div>
                      <p className="truncate text-xs text-muted">
                        {payment.user.email}
                        {payment.customerEmail && payment.customerEmail !== payment.user.email
                          ? ` · ${payment.customerEmail}`
                          : ""}
                      </p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-semibold text-muted">
                        <span>{dateTimeFormatter.format(payment.createdAt)}</span>
                        {payment.invoiceNumber ? (
                          <span>
                            {t("invoices.numberValue", { number: payment.invoiceNumber })}
                          </span>
                        ) : payment.status === "paid" ? (
                          <span>{t("invoices.generating")}</span>
                        ) : null}
                        {payment.refundedAt ? (
                          <span>
                            {t("admin.refundedOn", {
                              date: dateTimeFormatter.format(payment.refundedAt),
                            })}
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[10px] text-muted">
                        {payment.providerRef}
                        {payment.providerPaymentRef ? ` · ${payment.providerPaymentRef}` : ""}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center justify-end gap-1.5">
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
                      ) : payment.status === "pending" ? (
                        <span className="text-[11px] font-semibold text-muted">
                          {t("invoices.pendingNote")}
                        </span>
                      ) : null}
                      <Link
                        href={`/admin/users/${payment.user.id}`}
                        className="inline-flex h-8 items-center rounded-lg border border-line bg-surface px-2.5 text-[11px] font-bold text-ink-soft hover:border-brand-300 hover:text-ink"
                      >
                        {t("admin.viewUser")}
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {data.totalPages > 1 ? (
            <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs font-semibold text-muted">
              <span>
                {t("admin.paymentsPageSummary", {
                  page: data.safePage,
                  pages: data.totalPages,
                  total: data.total,
                })}
              </span>
              <div className="flex items-center gap-1">
                <Link
                  href={paymentsPageHref(Math.max(1, data.safePage - 1))}
                  aria-disabled={data.safePage <= 1}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg border border-line bg-surface hover:border-brand-300 hover:text-ink",
                    data.safePage <= 1 && "pointer-events-none opacity-40",
                  )}
                >
                  <ChevronLeft className="size-4" />
                </Link>
                <Link
                  href={paymentsPageHref(Math.min(data.totalPages, data.safePage + 1))}
                  aria-disabled={data.safePage >= data.totalPages}
                  className={cn(
                    "grid size-8 place-items-center rounded-lg border border-line bg-surface hover:border-brand-300 hover:text-ink",
                    data.safePage >= data.totalPages && "pointer-events-none opacity-40",
                  )}
                >
                  <ChevronRight className="size-4" />
                </Link>
              </div>
            </div>
          ) : null}
        </section>
      )}
    </div>
  );
}
