import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CreditCard,
  Crown,
  Download,
  ExternalLink,
  History,
  ListChecks,
  MonitorSmartphone,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { summarizeEntitlementRows } from "@/lib/access";
import { describeDevice } from "@/lib/device-shared";
import { formatMoney } from "@/lib/billing-shared";
import { ensurePaymentInvoice } from "@/lib/billing";
import { isStripeConfigured } from "@/lib/stripe";
import { INTL_LOCALES } from "@/lib/premium-shared";
import { Badge } from "@/components/ui/badge";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { UserRoleSelect } from "@/components/admin/user-role-select";
import { UserStatusSelect } from "@/components/admin/user-status-select";
import { RevokeSessionsButton } from "@/components/admin/revoke-sessions-button";
import { EntitlementRevokeButton } from "@/components/admin/entitlement-revoke-button";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.userDetailTitle") };
}

function initials(name: string | null, email: string) {
  const source = (name || email).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

const REQUEST_TONE: Record<string, "neutral" | "brand" | "ok" | "bad"> = {
  PENDING: "brand",
  APPROVED: "ok",
  DENIED: "bad",
};

const REQUEST_KEY = {
  PENDING: "admin.accessRequestStatusPending",
  APPROVED: "admin.accessRequestStatusApproved",
  DENIED: "admin.accessRequestStatusDenied",
} as const;

export default async function AdminUserDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requireAdmin();
  const actorRole = (session.user as { role?: string }).role;
  if (actorRole !== "ADMIN") redirect("/admin");

  const { id } = await params;
  const lang = await getLang();
  const t = getT(lang);
  const dateTimeFormatter = new Intl.DateTimeFormat(INTL_LOCALES[lang], {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      _count: { select: { attempts: true, progress: true } },
      entitlements: {
        where: { plan: { not: "FREE" } },
        orderBy: { createdAt: "desc" },
      },
      sessions: { orderBy: { createdAt: "desc" } },
      loginEvents: { orderBy: { createdAt: "desc" }, take: 20 },
      payments: { orderBy: { createdAt: "desc" }, take: 20 },
      progress: { orderBy: { lastSeenAt: "desc" }, take: 1, select: { lastSeenAt: true } },
      accessRequests: { orderBy: { createdAt: "desc" }, take: 5 },
    },
  });
  if (!user) notFound();

  let payments = user.payments;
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

  const now = new Date();
  const isSelf = user.id === session.user.id;
  const premium = summarizeEntitlementRows(user.entitlements, now);
  const paidTotal = payments
    .filter((payment) => payment.status === "paid")
    .reduce((sum, payment) => sum + payment.amountCents, 0);
  const lastActivity = user.progress[0]?.lastSeenAt ?? null;

  const planLabel = (plan: string) =>
    plan === "PREMIUM_QUARTERLY"
      ? t("admin.planQuarterly")
      : plan === "PREMIUM_LIFETIME"
        ? t("admin.planLifetime")
        : plan;

  const stats = [
    {
      label: t("admin.attemptsCount", { count: user._count.attempts }),
      value: user._count.attempts,
      icon: ListChecks,
      tone: "bg-brand-50 text-accent",
    },
    {
      label: t("admin.trackedQuestions"),
      value: user._count.progress,
      icon: BookOpen,
      tone: "bg-surface-strong text-ink-soft",
    },
    {
      label: t("admin.premiumStatusLabel"),
      value: premium.active
        ? premium.unlimited
          ? t("admin.premiumUnlimited")
          : t("admin.premiumUntil", {
              date: premium.expiresAt ? dateTimeFormatter.format(premium.expiresAt) : "—",
            })
        : t("admin.premiumFree"),
      icon: Crown,
      tone: "bg-ok-50 text-ok-700",
      compact: true,
    },
    {
      label: t("admin.totalPaid"),
      value: formatMoney(paidTotal, "EUR", lang),
      icon: Wallet,
      tone: "bg-brand-50 text-accent",
      compact: true,
    },
  ];

  return (
    <div className="animate-in space-y-6">
      <div>
        <Link
          href="/admin/users"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {t("admin.backToUsers")}
        </Link>
      </div>

      <header className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-4 bg-brand-50/40 p-5 sm:p-6">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid size-14 shrink-0 place-items-center rounded-full bg-surface text-sm font-extrabold uppercase text-accent ring-1 ring-accent/30">
              {initials(user.name, user.email)}
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="truncate text-2xl font-semibold tracking-tight text-ink">
                  {user.name || t("admin.unnamed")}
                </h1>
                {isSelf ? (
                  <Badge tone="brand" className="px-2 py-0 text-[10px]">
                    {t("admin.you")}
                  </Badge>
                ) : null}
                <Badge tone={premium.active ? "brand" : "neutral"}>
                  {premium.active ? t("admin.premiumLabel") : t("admin.premiumFree")}
                </Badge>
              </div>
              <p className="mt-1 truncate text-sm text-muted">{user.email}</p>
              <p className="mt-1 text-[11px] text-muted">
                {t("admin.userIdLabel")}: <span className="font-mono">{user.id}</span>
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <UserRoleSelect userId={user.id} role={user.role} isSelf={isSelf} />
            <UserStatusSelect userId={user.id} status={user.status} isSelf={isSelf} />
          </div>
        </div>
        <dl className="grid gap-3 border-t border-line p-5 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="font-bold text-muted">{t("admin.joinedLabel")}</dt>
            <dd className="mt-0.5 text-ink">{dateTimeFormatter.format(user.createdAt)}</dd>
          </div>
          <div>
            <dt className="font-bold text-muted">{t("admin.lastLoginLabel")}</dt>
            <dd className="mt-0.5 text-ink">
              {user.lastLoginAt
                ? dateTimeFormatter.format(user.lastLoginAt)
                : t("admin.neverLoggedIn")}
            </dd>
          </div>
          <div>
            <dt className="font-bold text-muted">{t("admin.loginCountLabel")}</dt>
            <dd className="mt-0.5 text-ink">{user.loginCount}</dd>
          </div>
          <div>
            <dt className="font-bold text-muted">{t("admin.lastActivityLabel")}</dt>
            <dd className="mt-0.5 text-ink">
              {lastActivity ? dateTimeFormatter.format(lastActivity) : "—"}
            </dd>
          </div>
        </dl>
      </header>

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-3 p-4">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", stat.tone)}>
                <Icon className="size-4" />
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {stat.compact ? (
                    <span className="normal-case tracking-normal">{stat.label}</span>
                  ) : (
                    stat.label
                  )}
                </p>
                <p
                  className={cn(
                    "mt-0.5 truncate font-extrabold tracking-tight text-ink",
                    stat.compact ? "text-sm" : "text-xl",
                  )}
                >
                  {stat.value}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
        <section className="card overflow-hidden">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-4">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                <MonitorSmartphone className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">{t("admin.sessionsTitle")}</h2>
                <p className="mt-0.5 text-xs text-muted">{t("admin.sessionsHint")}</p>
              </div>
            </div>
            <RevokeSessionsButton
              userId={user.id}
              disabled={isSelf}
              disabledReason={t("admin.cantRevokeOwnSessions")}
            />
          </div>

          <div className="space-y-5 p-5">
            <div>
              <h3 className="text-[11px] font-bold uppercase tracking-wide text-muted">
                {t("admin.activeSessions")}
              </h3>
              {user.sessions.length === 0 ? (
                <p className="mt-2 rounded-xl border border-line bg-surface-muted/60 px-3 py-4 text-xs text-muted">
                  {t("admin.noActiveSessions")}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-line rounded-xl border border-line">
                  {user.sessions.map((s) => (
                    <li
                      key={s.id}
                      className="flex flex-wrap items-start justify-between gap-2 px-3.5 py-3"
                    >
                      <div className="min-w-0">
                        <p
                          className="text-sm font-semibold text-ink"
                          title={s.userAgent ?? undefined}
                        >
                          {describeDevice(s.userAgent) ?? t("settings.unknownDevice")}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {t("admin.ipLabel", { ip: s.ipAddress ?? "—" })}
                        </p>
                        <p className="mt-0.5 truncate font-mono text-[10px] text-muted">{s.id}</p>
                      </div>
                      <div className="text-end text-[11px] text-muted">
                        <p className="font-semibold">
                          {t("admin.loginAt", { date: dateTimeFormatter.format(s.createdAt) })}
                        </p>
                        <p>{t("admin.lastSeenAt", { date: dateTimeFormatter.format(s.updatedAt) })}</p>
                        <p>{t("admin.expiresAt", { date: dateTimeFormatter.format(s.expiresAt) })}</p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">
                <History className="size-3.5" />
                {t("admin.loginHistoryTitle")}
              </h3>
              {user.loginEvents.length === 0 ? (
                <p className="mt-2 rounded-xl border border-line bg-surface-muted/60 px-3 py-4 text-xs text-muted">
                  {t("admin.noLoginHistory")}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-line">
                  {user.loginEvents.map((event) => (
                    <li
                      key={event.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-xs"
                    >
                      <span className="min-w-0" title={event.userAgent ?? undefined}>
                        <span className="font-semibold text-ink">
                          {describeDevice(event.userAgent) ?? t("settings.unknownDevice")}
                        </span>
                        {event.ipAddress ? (
                          <span className="text-muted"> · {event.ipAddress}</span>
                        ) : null}
                      </span>
                      <span className="shrink-0 text-muted">
                        {dateTimeFormatter.format(event.createdAt)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </section>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
              <div className="flex items-start gap-3">
                <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                  <Crown className="size-4" />
                </span>
                <div>
                  <h2 className="text-sm font-bold text-ink">{t("admin.entitlementsTitle")}</h2>
                  <p className="mt-0.5 text-xs text-muted">{t("admin.entitlementsHint")}</p>
                </div>
              </div>
              <Link
                href="/admin/access-requests"
                className="text-xs font-bold text-accent hover:underline"
              >
                {t("admin.nav.accessRequests")}
              </Link>
            </div>

            {user.entitlements.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">
                {t("admin.noEntitlements")}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {user.entitlements.map((ent) => {
                  const active =
                    ent.status === "active" &&
                    (ent.currentPeriodEnd === null || ent.currentPeriodEnd > now);
                  return (
                    <li
                      key={ent.id}
                      className="flex flex-wrap items-start justify-between gap-3 px-5 py-3.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-bold text-ink">{planLabel(ent.plan)}</p>
                          <Badge
                            tone={active ? "ok" : ent.status === "revoked" ? "bad" : "neutral"}
                            className="px-2 py-0 text-[10px]"
                          >
                            {active
                              ? t("admin.entitlementActive")
                              : ent.status === "revoked"
                                ? t("admin.entitlementRevoked")
                                : t("admin.entitlementExpired")}
                          </Badge>
                          <Badge tone="neutral" className="px-2 py-0 text-[10px]">
                            {ent.provider === "manual"
                              ? t("admin.sourceManual")
                              : t("admin.sourceStripe")}
                          </Badge>
                        </div>
                        <p className="mt-1 text-xs font-semibold text-muted">
                          {active
                            ? ent.currentPeriodEnd === null
                              ? t("admin.premiumUnlimited")
                              : t("admin.premiumUntil", {
                                  date: dateTimeFormatter.format(ent.currentPeriodEnd),
                                })
                            : ent.currentPeriodEnd
                              ? t("admin.expiredOn", {
                                  date: dateTimeFormatter.format(ent.currentPeriodEnd),
                                })
                              : t("admin.entitlementRevoked")}
                        </p>
                        <p className="mt-0.5 text-[11px] text-muted">
                          {t("admin.entitlementCreatedAt", {
                            date: dateTimeFormatter.format(ent.createdAt),
                          })}
                          {ent.grantedBy ? ` · ${t("admin.grantedBy", { id: ent.grantedBy })}` : ""}
                        </p>
                        {ent.note ? (
                          <p className="mt-1 rounded-lg bg-surface-muted px-2.5 py-1.5 text-[11px] text-ink-soft">
                            {ent.note}
                          </p>
                        ) : null}
                      </div>
                      {active ? <EntitlementRevokeButton entitlementId={ent.id} /> : null}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-start gap-3 border-b border-line px-5 py-4">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
                <ShieldCheck className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-bold text-ink">{t("admin.userAccessRequestsTitle")}</h2>
                <p className="mt-0.5 text-xs text-muted">{t("admin.userAccessRequestsHint")}</p>
              </div>
            </div>
            {user.accessRequests.length === 0 ? (
              <p className="px-5 py-6 text-center text-xs text-muted">
                {t("admin.noAccessRequestsForUser")}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {user.accessRequests.map((request) => (
                  <li key={request.id} className="px-5 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <Badge tone={REQUEST_TONE[request.status] ?? "neutral"}>
                        {t(REQUEST_KEY[request.status as keyof typeof REQUEST_KEY])}
                      </Badge>
                      <span className="text-[11px] text-muted">
                        {dateTimeFormatter.format(request.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 line-clamp-2 text-xs text-ink-soft">{request.message}</p>
                    {request.adminNote ? (
                      <p className="mt-1 text-[11px] font-semibold text-muted">
                        {t("admin.accessRequestNote")}: {request.adminNote}
                      </p>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      </div>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-4">
          <div className="flex items-start gap-3">
            <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-accent">
              <CreditCard className="size-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-ink">{t("admin.userPaymentsTitle")}</h2>
              <p className="mt-0.5 text-xs text-muted">{t("admin.userPaymentsHint")}</p>
            </div>
          </div>
          <Link
            href={`/admin/payments?view=payments&q=${encodeURIComponent(user.email)}`}
            className="inline-flex h-8 items-center rounded-lg border border-line bg-surface px-3 text-xs font-bold text-ink hover:border-brand-300"
          >
            {t("admin.viewAllPayments")}
          </Link>
        </div>
        {payments.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">{t("admin.noPayments")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {payments.map((payment) => {
              const invoiceReady = Boolean(payment.invoiceHostedUrl || payment.invoicePdfUrl);
              return (
                <li
                  key={payment.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-3.5"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-ink">
                        {formatMoney(payment.amountCents, payment.currency, lang)}
                      </p>
                      <PaymentStatusBadge status={payment.status} />
                      <span className="text-xs font-semibold text-muted">
                        {planLabel(payment.plan)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-[11px] font-semibold text-muted">
                      {dateTimeFormatter.format(payment.createdAt)}
                      {payment.invoiceNumber
                        ? ` · ${t("invoices.numberValue", { number: payment.invoiceNumber })}`
                        : ""}
                      {payment.refundedAt
                        ? ` · ${t("admin.refundedOn", {
                            date: dateTimeFormatter.format(payment.refundedAt),
                          })}`
                        : ""}
                    </p>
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
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
