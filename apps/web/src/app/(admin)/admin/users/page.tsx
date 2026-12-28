import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Crown,
  GraduationCap,
  PenLine,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { prisma, type Prisma } from "@civic/db";
import { requireAdmin } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { USER_STATUSES, isUserStatus, type UserStatus } from "@/lib/admin-users";
import { activePremiumWhere, summarizeEntitlementRows } from "@/lib/access";
import { describeDevice } from "@/lib/device-shared";
import { formatMoney } from "@/lib/billing-shared";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { PageHeader } from "@/components/page-header";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { UserRoleSelect } from "@/components/admin/user-role-select";
import { UserStatusSelect } from "@/components/admin/user-status-select";
import { cn } from "@/lib/utils";
import type { TranslationKey } from "@civic/i18n";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.nav.users") };
}

const PAGE_SIZE = 20;
const ROLE_FILTERS: { value: string; labelKey: TranslationKey }[] = [
  { value: "", labelKey: "common.all" },
  { value: "LEARNER", labelKey: "role.learners" },
  { value: "EDITOR", labelKey: "role.editors" },
  { value: "ADMIN", labelKey: "role.admins" },
];
const STATUS_KEYS: Record<UserStatus, TranslationKey> = {
  ACTIVE: "userStatus.active",
  INACTIVE: "userStatus.inactive",
  SUSPENDED: "userStatus.suspended",
};
const VALID_ROLES = new Set(["LEARNER", "EDITOR", "ADMIN"]);
const VALID_PREMIUM_FILTERS = new Set(["active", "none"]);

function initials(name: string | null, email: string) {
  const source = (name || email).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

export default async function AdminUsersPage({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    role?: string;
    status?: string;
    premium?: string;
    page?: string;
  }>;
}) {
  const session = await requireAdmin();
  const actorRole = (session.user as { role?: string }).role;
  if (actorRole !== "ADMIN") redirect("/admin");

  const lang = await getLang();
  const t = getT(lang);
  const dateLocale =
    lang === "fr"
      ? "fr-FR"
      : lang === "ar"
        ? "ar"
        : lang === "bn"
          ? "bn-BD"
          : lang === "ps"
            ? "ps-AF"
            : "en-GB";
  const dateFormatter = new Intl.DateTimeFormat(dateLocale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const params = await searchParams;
  const q = params.q?.trim() ?? "";
  const roleFilter = params.role && VALID_ROLES.has(params.role) ? params.role : "";
  const statusFilter: UserStatus | "" =
    params.status && isUserStatus(params.status) ? params.status : "";
  const premiumFilter =
    params.premium && VALID_PREMIUM_FILTERS.has(params.premium) ? params.premium : "";
  const currentPage = Math.max(1, Number(params.page) || 1);
  const now = new Date();
  const premiumWhere = activePremiumWhere(now);

  const where: Prisma.UserWhereInput = {
    ...(roleFilter ? { role: roleFilter as "LEARNER" | "EDITOR" | "ADMIN" } : {}),
    ...(statusFilter ? { status: statusFilter } : {}),
    ...(premiumFilter === "active"
      ? { entitlements: { some: premiumWhere } }
      : premiumFilter === "none"
        ? { entitlements: { none: premiumWhere } }
        : {}),
    ...(q
      ? {
          OR: [{ name: { contains: q } }, { email: { contains: q } }],
        }
      : {}),
  };

  const [total, roleCounts, activePremiumCount] = await Promise.all([
    prisma.user.count({ where }),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.user.count({ where: { entitlements: { some: premiumWhere } } }),
  ]);

  const counts: Record<string, number> = { LEARNER: 0, EDITOR: 0, ADMIN: 0 };
  for (const row of roleCounts) counts[row.role] = row._count._all;
  const totalUsers = Object.values(counts).reduce((sum, value) => sum + value, 0);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);

  const users = await prisma.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (safePage - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: {
      _count: { select: { attempts: true, progress: true } },
      entitlements: {
        where: { status: "active", plan: { not: "FREE" } },
        orderBy: { createdAt: "desc" },
        select: { id: true, plan: true, status: true, provider: true, currentPeriodEnd: true },
      },
      sessions: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { userAgent: true, ipAddress: true, createdAt: true },
      },
      payments: {
        orderBy: { createdAt: "desc" },
        take: 1,
        select: { status: true, amountCents: true, currency: true, invoiceNumber: true },
      },
    },
  });

  const filterHref = (nextRole: string) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (nextRole) query.set("role", nextRole);
    if (statusFilter) query.set("status", statusFilter);
    if (premiumFilter) query.set("premium", premiumFilter);
    const suffix = query.toString();
    return suffix ? `/admin/users?${suffix}` : "/admin/users";
  };

  const pageHref = (pageNumber: number) => {
    const query = new URLSearchParams();
    if (q) query.set("q", q);
    if (roleFilter) query.set("role", roleFilter);
    if (statusFilter) query.set("status", statusFilter);
    if (premiumFilter) query.set("premium", premiumFilter);
    if (pageNumber > 1) query.set("page", String(pageNumber));
    const suffix = query.toString();
    return suffix ? `/admin/users?${suffix}` : "/admin/users";
  };

  const stats = [
    { label: t("admin.nav.users"), value: totalUsers, icon: Users, tone: "bg-surface-strong text-ink-soft" },
    { label: t("role.learners"), value: counts.LEARNER, icon: GraduationCap, tone: "bg-brand-50 text-accent" },
    { label: t("admin.activePremiumUsers"), value: activePremiumCount, icon: Crown, tone: "bg-ok-50 text-ok-700" },
    { label: t("role.editors"), value: counts.EDITOR, icon: PenLine, tone: "bg-surface-strong text-ink-soft" },
    { label: t("role.admins"), value: counts.ADMIN, icon: ShieldCheck, tone: "bg-ok-50 text-ok-700" },
  ];

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<Users className="size-5" />}
        title={t("admin.nav.users")}
        subtitle={t("admin.usersSubtitle")}
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <div key={stat.label} className="card flex items-center gap-3 p-4">
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", stat.tone)}>
                <Icon className="size-4" />
              </span>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-muted">
                  {stat.label}
                </p>
                <p className="mt-0.5 text-xl font-extrabold tracking-tight text-ink">
                  {stat.value}
                </p>
              </div>
            </div>
          );
        })}
      </section>

      <section className="card overflow-hidden">
        <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3.5">
          <div className="flex flex-wrap gap-1.5">
            {ROLE_FILTERS.map((filter) => {
              const active = roleFilter === filter.value;
              const count = filter.value ? counts[filter.value] : totalUsers;
              return (
                <Link
                  key={filter.value || "all"}
                  href={filterHref(filter.value)}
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
                    {count}
                  </span>
                </Link>
              );
            })}
          </div>

          <form action="/admin/users" className="ml-auto flex flex-wrap items-center gap-2">
            {roleFilter ? <input type="hidden" name="role" value={roleFilter} /> : null}
            <Select
              name="status"
              defaultValue={statusFilter}
              aria-label={t("admin.status")}
              className="h-9 w-36 text-xs"
            >
              <option value="">{t("admin.allStatuses")}</option>
              {USER_STATUSES.map((status) => (
                <option key={status} value={status}>
                  {t(STATUS_KEYS[status])}
                </option>
              ))}
            </Select>
            <Select
              name="premium"
              defaultValue={premiumFilter}
              aria-label={t("admin.premiumFilter")}
              className="h-9 w-36 text-xs"
            >
              <option value="">{t("admin.allPlans")}</option>
              <option value="active">{t("admin.premiumActiveFilter")}</option>
              <option value="none">{t("admin.premiumFreeFilter")}</option>
            </Select>
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
              <Input
                name="q"
                defaultValue={q}
                placeholder={t("admin.searchUsersPlaceholder")}
                className="h-9 w-52 pl-9 text-xs"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-9 items-center rounded-lg bg-primary px-3.5 text-xs font-bold text-white hover:bg-primary-hover"
            >
              {t("common.search")}
            </button>
            {q || roleFilter || statusFilter || premiumFilter ? (
              <Link
                href="/admin/users"
                className="text-xs font-bold text-muted hover:text-ink"
              >
                {t("common.reset")}
              </Link>
            ) : null}
          </form>
        </div>

        {users.length === 0 ? (
          <p className="px-5 py-10 text-center text-sm text-muted">
            {t("admin.noUsersFound")}
          </p>
        ) : (
          <ul className="divide-y divide-line">
            {users.map((user) => {
              const isSelf = user.id === session.user.id;
              const premium = summarizeEntitlementRows(user.entitlements, now);
              const latestSession = user.sessions[0];
              const lastLogin = user.lastLoginAt ?? latestSession?.createdAt ?? null;
              const device = describeDevice(latestSession?.userAgent);
              const lastPayment = user.payments[0];
              return (
                <li
                  key={user.id}
                  className="flex flex-wrap items-center gap-3 px-5 py-3.5 transition-colors hover:bg-surface-muted/60"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-extrabold uppercase text-accent ring-1 ring-accent/20">
                    {initials(user.name, user.email)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/users/${user.id}`}
                        className="truncate text-sm font-bold text-ink hover:text-accent hover:underline"
                      >
                        {user.name || t("admin.unnamed")}
                      </Link>
                      {isSelf ? (
                        <Badge tone="brand" className="px-2 py-0 text-[10px]">
                          {t("admin.you")}
                        </Badge>
                      ) : null}
                      <Badge
                        tone={premium.active ? "brand" : "neutral"}
                        className="px-2 py-0 text-[10px]"
                      >
                        {premium.active
                          ? premium.unlimited
                            ? t("admin.premiumUnlimited")
                            : t("admin.premiumUntil", {
                                date: premium.expiresAt
                                  ? dateFormatter.format(premium.expiresAt)
                                  : "—",
                              })
                          : t("admin.premiumFree")}
                      </Badge>
                    </div>
                    <p className="truncate text-xs text-muted">{user.email}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] font-semibold text-muted">
                      <span>
                        {t("admin.joinedOn", { date: dateFormatter.format(user.createdAt) })}
                      </span>
                      <span>
                        {lastLogin
                          ? t("admin.lastLoginOn", { date: dateFormatter.format(lastLogin) })
                          : t("admin.neverLoggedIn")}
                      </span>
                      {latestSession ? (
                        <span title={latestSession.userAgent ?? undefined}>
                          {t("admin.deviceLogin", {
                            device: device ?? t("settings.unknownDevice"),
                          })}
                        </span>
                      ) : null}
                      {latestSession?.ipAddress ? <span>{latestSession.ipAddress}</span> : null}
                      <span>{t("admin.attemptsCount", { count: user._count.attempts })}</span>
                      <span>
                        {t("admin.trackedQuestionsCount", { count: user._count.progress })}
                      </span>
                      <Link
                        href={`/admin/users/${user.id}`}
                        className="font-bold text-accent hover:underline"
                      >
                        {t("admin.viewUser")}
                      </Link>
                    </div>
                    {lastPayment ? (
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] font-semibold text-muted">
                        <span>{t("admin.latestPayment")}</span>
                        <PaymentStatusBadge status={lastPayment.status} />
                        <span className="tabular-nums text-ink-soft">
                          {formatMoney(lastPayment.amountCents, lastPayment.currency, lang)}
                        </span>
                        {lastPayment.invoiceNumber ? (
                          <span>
                            · {t("invoices.numberValue", { number: lastPayment.invoiceNumber })}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <UserRoleSelect userId={user.id} role={user.role} isSelf={isSelf} />
                    <UserStatusSelect userId={user.id} status={user.status} isSelf={isSelf} />
                  </div>
                </li>
              );
            })}
          </ul>
        )}

        {totalPages > 1 ? (
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs font-semibold text-muted">
            <span>
              {t("admin.usersPageSummary", {
                page: safePage,
                pages: totalPages,
                total,
              })}
            </span>
            <div className="flex items-center gap-1">
              <Link
                href={pageHref(Math.max(1, safePage - 1))}
                aria-disabled={safePage <= 1}
                className={cn(
                  "grid size-8 place-items-center rounded-lg border border-line bg-surface hover:border-brand-300 hover:text-ink",
                  safePage <= 1 && "pointer-events-none opacity-40",
                )}
              >
                <ChevronLeft className="size-4" />
              </Link>
              <Link
                href={pageHref(Math.min(totalPages, safePage + 1))}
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
      </section>
    </div>
  );
}
