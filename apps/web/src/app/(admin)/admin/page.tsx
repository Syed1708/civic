import Link from "next/link";
import type { ReactNode } from "react";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  ClipboardList,
  CreditCard,
  GraduationCap,
  Layers,
  LayoutDashboard,
  ListChecks,
  Plus,
  ShieldCheck,
  Users,
} from "lucide-react";
import { prisma } from "@civic/db";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { getSiteSettings } from "@/lib/site-settings";
import { activePremiumWhere } from "@/lib/access";
import { formatMoney } from "@/lib/billing-shared";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { PaymentStatusBadge } from "@/components/payment-status-badge";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn, formatPoints, formatRelative } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.title") };
}

const STAT_TONES = {
  brand: "bg-brand-50 text-accent",
  ok: "bg-ok-50 text-ok-700",
  neutral: "bg-surface-strong text-ink-soft",
  amber: "bg-warn-50 text-warn-700",
} as const;

function roleKey(role: string) {
  return role === "ADMIN"
    ? ("role.admin" as const)
    : role === "EDITOR"
      ? ("role.editor" as const)
      : ("role.learner" as const);
}

function roleTone(role: string): "ok" | "brand" | "neutral" {
  return role === "ADMIN" ? "ok" : role === "EDITOR" ? "brand" : "neutral";
}

function initials(name: string | null, email: string) {
  const source = (name || email).trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return source.slice(0, 2).toUpperCase();
}

function StatCard({
  href,
  icon,
  label,
  value,
  meta,
  tone,
}: {
  href: string;
  icon: ReactNode;
  label: string;
  value: string;
  meta: ReactNode;
  tone: keyof typeof STAT_TONES;
}) {
  return (
    <Link href={href} className="group block h-full">
      <div className="card lift flex h-full flex-col p-5">
        <div className="flex items-start justify-between gap-3">
          <span
            className={cn(
              "grid size-10 shrink-0 place-items-center rounded-xl",
              STAT_TONES[tone],
            )}
          >
            {icon}
          </span>
          <ArrowUpRight className="size-4 text-muted/50 transition-colors group-hover:text-accent" />
        </div>
        <p className="mt-4 text-3xl font-extrabold tracking-tight text-ink">{value}</p>
        <p className="mt-1 text-sm font-bold text-ink-soft">{label}</p>
        <div className="mt-1.5 text-xs font-medium leading-relaxed text-muted">{meta}</div>
      </div>
    </Link>
  );
}

function PanelHeader({
  icon,
  title,
  action,
}: {
  icon: ReactNode;
  title: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-brand-50 text-accent">
          {icon}
        </span>
        <h2 className="text-sm font-bold text-ink">{title}</h2>
      </div>
      {action ? <div className="flex items-center gap-2">{action}</div> : null}
    </div>
  );
}

function ManageLink({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 text-xs font-bold text-accent hover:underline"
    >
      {label}
      <ArrowRight className="size-3.5" />
    </Link>
  );
}

function StatusRow({
  label,
  href,
  children,
}: {
  label: string;
  href?: string;
  children: ReactNode;
}) {
  return (
    <li className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-surface-muted/60">
      {href ? (
        <Link
          href={href}
          className="text-sm font-semibold text-ink-soft hover:text-accent hover:underline"
        >
          {label}
        </Link>
      ) : (
        <span className="text-sm font-semibold text-ink-soft">{label}</span>
      )}
      {href ? (
        <Link href={href} aria-label={label}>
          {children}
        </Link>
      ) : (
        children
      )}
    </li>
  );
}

export default async function AdminDashboardPage() {
  const lang = await getLang();
  const t = getT(lang);

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 7);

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

  const [
    questions,
    modules,
    roleCounts,
    newUsersThisWeek,
    recentUsers,
    totalAttempts,
    passedAttempts,
    recentAttempts,
    theoryStatuses,
    totalMockTests,
    activeMockTests,
    openReports,
    pendingAccessRequests,
    paymentStatuses,
    activePremiumUsers,
    recentPayments,
    site,
  ] = await Promise.all([
    prisma.question.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.module.findMany({
      orderBy: [{ order: "asc" }, { id: "asc" }],
      include: {
        submodules: {
          select: { _count: { select: { questions: true } } },
        },
      },
    }),
    prisma.user.groupBy({ by: ["role"], _count: { _all: true } }),
    prisma.user.count({ where: { createdAt: { gte: weekAgo } } }),
    prisma.user.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, name: true, email: true, role: true, createdAt: true },
    }),
    prisma.attempt.count({ where: { finishedAt: { not: null } } }),
    prisma.attempt.count({ where: { finishedAt: { not: null }, passed: true } }),
    prisma.attempt.findMany({
      where: { finishedAt: { not: null } },
      orderBy: { startedAt: "desc" },
      take: 5,
      include: {
        user: { select: { name: true, email: true } },
        examType: true,
      },
    }),
    prisma.theory.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.mockTest.count(),
    prisma.mockTest.count({ where: { isActive: true } }),
    prisma.report.count({ where: { status: "OPEN" } }),
    prisma.accessRequest.count({ where: { status: "PENDING" } }),
    prisma.payment.groupBy({
      by: ["status"],
      _count: { _all: true },
      _sum: { amountCents: true },
    }),
    prisma.user.count({ where: { entitlements: { some: activePremiumWhere() } } }),
    prisma.payment.findMany({
      orderBy: { createdAt: "desc" },
      take: 3,
      include: { user: { select: { id: true, name: true, email: true } } },
    }),
    getSiteSettings(),
  ]);

  const statusCounts = Object.fromEntries(
    questions.map((row) => [row.status, row._count._all]),
  ) as Record<string, number>;
  const totalQuestions = questions.reduce((sum, row) => sum + row._count._all, 0);

  const counts: Record<string, number> = { LEARNER: 0, EDITOR: 0, ADMIN: 0 };
  for (const row of roleCounts) counts[row.role] = row._count._all;
  const totalUsers = Object.values(counts).reduce((sum, value) => sum + value, 0);

  const totalSubmodules = modules.reduce((sum, mod) => sum + mod.submodules.length, 0);

  const theoryWritten = theoryStatuses.reduce((sum, row) => sum + row._count._all, 0);
  const theoryPublished =
    theoryStatuses.find((row) => row.status === "PUBLISHED")?._count._all ?? 0;
  const theoryCoverage =
    totalSubmodules === 0 ? 0 : Math.round((theoryPublished / totalSubmodules) * 100);

  const passRate =
    totalAttempts === 0 ? 0 : Math.round((passedAttempts / totalAttempts) * 100);

  const paymentStatusMap = Object.fromEntries(
    paymentStatuses.map((row) => [
      row.status,
      { count: row._count._all, amount: row._sum.amountCents ?? 0 },
    ]),
  ) as Record<string, { count: number; amount: number }>;
  const paidRevenue = paymentStatusMap.paid?.amount ?? 0;
  const duePayments =
    (paymentStatusMap.pending?.count ?? 0) +
    (paymentStatusMap.expired?.count ?? 0) +
    (paymentStatusMap.failed?.count ?? 0);

  const pipeline = [
    {
      key: "PUBLISHED",
      label: t("status.published"),
      count: statusCounts.PUBLISHED ?? 0,
      bar: "bg-ok-500",
    },
    {
      key: "REVIEW",
      label: t("status.review"),
      count: statusCounts.REVIEW ?? 0,
      bar: "bg-brand-400",
    },
    {
      key: "DRAFT",
      label: t("status.draft"),
      count: statusCounts.DRAFT ?? 0,
      bar: "bg-line-strong",
    },
    {
      key: "RETIRED",
      label: t("status.retired"),
      count: statusCounts.RETIRED ?? 0,
      bar: "bg-muted/60",
    },
  ];

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<LayoutDashboard className="size-5" />}
        title={t("admin.title")}
        subtitle={t("admin.dashboardSubtitle")}
        actions={
          <>
            <Link
              href="/admin/users"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
            >
              <Users className="size-4" />
              {t("admin.nav.users")}
            </Link>
            <Link
              href="/admin/modules/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-surface px-4 text-sm font-bold text-ink hover:border-brand-300"
            >
              <Plus className="size-4" />
              {t("admin.newModule")}
            </Link>
            <Link
              href="/admin/questions/new"
              className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-primary-hover"
            >
              <Plus className="size-4" />
              {t("admin.newQuestion")}
            </Link>
          </>
        }
      />

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          href="/admin/questions"
          icon={<ListChecks className="size-5" />}
          label={t("admin.questions")}
          value={String(totalQuestions)}
          tone="brand"
          meta={t("admin.questionsBreakdown", {
            published: statusCounts.PUBLISHED ?? 0,
            drafts: (statusCounts.DRAFT ?? 0) + (statusCounts.REVIEW ?? 0),
          })}
        />
        <StatCard
          href="/admin/users"
          icon={<Users className="size-5" />}
          label={t("admin.nav.users")}
          value={String(totalUsers)}
          tone="ok"
          meta={
            <>
              <span className="block">
                {t("admin.userBreakdown", {
                  learners: counts.LEARNER,
                  editors: counts.EDITOR,
                  admins: counts.ADMIN,
                })}
              </span>
              <span className="block font-semibold text-accent">
                {t("admin.newThisWeek", { count: newUsersThisWeek })}
              </span>
            </>
          }
        />
        <StatCard
          href="/admin/modules"
          icon={<Layers className="size-5" />}
          label={t("admin.modules")}
          value={String(modules.length)}
          tone="neutral"
          meta={t("admin.submodulesCount", { count: totalSubmodules })}
        />
        <StatCard
          href="/admin/mock-tests"
          icon={<ClipboardList className="size-5" />}
          label={t("admin.nav.mockTests")}
          value={String(totalMockTests)}
          tone="amber"
          meta={t("admin.mockTestCardMeta", {
            active: activeMockTests,
            total: totalMockTests,
          })}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)] xl:items-start">
        <div className="space-y-6">
          <section className="card overflow-hidden">
            <PanelHeader
              icon={<ListChecks className="size-4" />}
              title={t("admin.questionPipeline")}
              action={<ManageLink href="/admin/questions" label={t("admin.manage")} />}
            />
            <div className="space-y-4 p-5">
              <div className="flex h-2.5 overflow-hidden rounded-full bg-surface-strong">
                {pipeline.map((row) =>
                  row.count > 0 ? (
                    <div
                      key={row.key}
                      className={cn("h-full transition-[width] duration-500", row.bar)}
                      style={{
                        width: `${(row.count / Math.max(1, totalQuestions)) * 100}%`,
                      }}
                      title={`${row.label} — ${row.count}`}
                    />
                  ) : null,
                )}
              </div>
              <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {pipeline.map((row) => (
                  <li
                    key={row.key}
                    className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5"
                  >
                    <span className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wide text-muted">
                      <span className={cn("size-1.5 rounded-full", row.bar)} />
                      {row.label}
                    </span>
                    <p className="mt-1 text-lg font-extrabold tracking-tight text-ink">
                      {row.count}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          <section className="card overflow-hidden">
            <PanelHeader
              icon={<GraduationCap className="size-4" />}
              title={t("progress.recent")}
              action={
                <>
                  <span className="text-xs font-semibold text-muted">
                    {t("admin.attemptsCount", { count: totalAttempts })}
                  </span>
                  {totalAttempts > 0 ? (
                    <Badge
                      tone={passRate >= 80 ? "ok" : passRate >= 50 ? "brand" : "bad"}
                    >
                      {t("admin.passRate", { rate: passRate })}
                    </Badge>
                  ) : null}
                </>
              }
            />
            {recentAttempts.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{t("progress.none")}</p>
            ) : (
              <ul className="divide-y divide-line">
                {recentAttempts.map((attempt) => {
                  const passed = attempt.passed === true;
                  const userName =
                    attempt.user?.name || attempt.user?.email || t("admin.deletedUser");
                  return (
                    <li key={attempt.id} className="flex items-center gap-3 px-5 py-3">
                      <span
                        className={cn(
                          "grid h-9 min-w-14 shrink-0 place-items-center rounded-xl px-2 text-xs font-extrabold tabular-nums",
                          passed ? "bg-ok-50 text-ok-700" : "bg-bad-50 text-bad-700",
                        )}
                      >
                        {formatPoints(attempt.score ?? 0)}/{formatPoints(attempt.total)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-ink">{userName}</p>
                        <p className="mt-0.5 truncate text-xs text-muted">
                          {pickLabel(lang, attempt.examType)} ·{" "}
                          {formatRelative(attempt.startedAt, dateLocale)}
                        </p>
                      </div>
                      <Badge tone={passed ? "ok" : "bad"}>
                        {passed ? t("exam.passed") : t("exam.failed")}
                      </Badge>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <section className="card overflow-hidden">
            <PanelHeader
              icon={<Layers className="size-4" />}
              title={t("admin.modules")}
              action={<ManageLink href="/admin/modules" label={t("admin.manage")} />}
            />
            {modules.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">{t("admin.noModules")}</p>
            ) : (
              <ul className="divide-y divide-line">
                {modules.map((mod) => {
                  const questionCount = mod.submodules.reduce(
                    (sum, sub) => sum + sub._count.questions,
                    0,
                  );
                  return (
                    <li key={mod.id}>
                      <Link
                        href={`/admin/modules/${mod.id}`}
                        className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-brand-50"
                      >
                        <ModuleIcon icon={mod.icon} color={mod.color} size="sm" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-semibold text-ink">
                            {pickLabel(lang, mod)}
                          </span>
                          <span className="block font-mono text-[11px] text-muted">
                            {mod.code}
                          </span>
                        </span>
                        <span className="shrink-0 text-end text-xs font-semibold text-muted">
                          <span className="block">
                            {t("admin.submodulesCount", { count: mod.submodules.length })}
                          </span>
                          <span className="block text-[11px]">
                            {t("admin.questionsCount", { count: questionCount })}
                          </span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-6">
          <section className="card overflow-hidden">
            <PanelHeader
              icon={<Users className="size-4" />}
              title={t("admin.recentUsers")}
              action={<ManageLink href="/admin/users" label={t("admin.manage")} />}
            />
            {recentUsers.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted">
                {t("admin.noUsersYet")}
              </p>
            ) : (
              <ul className="divide-y divide-line">
                {recentUsers.map((user) => (
                  <li key={user.id}>
                    <Link
                      href={`/admin/users?q=${encodeURIComponent(user.email)}`}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-brand-50"
                    >
                      <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-50 text-xs font-extrabold uppercase text-accent ring-1 ring-accent/20">
                        {initials(user.name, user.email)}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {user.name || t("admin.unnamed")}
                        </span>
                        <span className="block truncate text-xs text-muted">{user.email}</span>
                        <span className="mt-0.5 block text-[11px] font-semibold text-muted">
                          {t("admin.joinedOn", {
                            date: dateFormatter.format(user.createdAt),
                          })}
                        </span>
                      </span>
                      <Badge tone={roleTone(user.role)}>{t(roleKey(user.role))}</Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card overflow-hidden">
            <PanelHeader
              icon={<CreditCard className="size-4" />}
              title={t("admin.premiumPaymentsPanel")}
              action={<ManageLink href="/admin/payments" label={t("admin.manage")} />}
            />
            <div className="grid grid-cols-2 gap-3 p-4">
              <div className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                  {t("admin.activePremiumUsers")}
                </p>
                <p className="mt-0.5 text-lg font-extrabold tracking-tight text-ink">
                  {activePremiumUsers}
                </p>
              </div>
              <div className="rounded-xl border border-line bg-surface-muted/60 px-3 py-2.5">
                <p className="text-[10px] font-bold uppercase tracking-wide text-muted">
                  {t("admin.totalCollected")}
                </p>
                <p className="mt-0.5 truncate text-lg font-extrabold tracking-tight text-ink">
                  {formatMoney(paidRevenue, "EUR", lang)}
                </p>
              </div>
            </div>
            {duePayments > 0 ? (
              <p className="border-t border-line px-5 py-2.5 text-[11px] font-semibold text-muted">
                {t("admin.paymentsPendingFailedMeta", { count: duePayments })}
              </p>
            ) : null}
            {recentPayments.length === 0 ? (
              <p className="border-t border-line px-5 py-6 text-center text-xs text-muted">
                {t("admin.noPaymentsFound")}
              </p>
            ) : (
              <ul className="divide-y divide-line border-t border-line">
                {recentPayments.map((payment) => (
                  <li key={payment.id}>
                    <Link
                      href={`/admin/users/${payment.user.id}`}
                      className="flex items-center gap-3 px-5 py-3 transition-colors hover:bg-brand-50"
                    >
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold text-ink">
                          {payment.user.name || payment.user.email || t("admin.unnamed")}
                        </span>
                        <span className="mt-0.5 block text-[11px] font-semibold text-muted">
                          {dateFormatter.format(payment.createdAt)}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs font-extrabold tabular-nums text-ink">
                        {formatMoney(payment.amountCents, payment.currency, lang)}
                      </span>
                      <PaymentStatusBadge status={payment.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="card overflow-hidden">
            <PanelHeader
              icon={<BookOpen className="size-4" />}
              title={t("admin.theoryCoverage")}
              action={<ManageLink href="/admin/theory" label={t("admin.manage")} />}
            />
            <div className="p-5">
              <div className="flex flex-wrap items-end justify-between gap-2">
                <p className="text-3xl font-extrabold tracking-tight text-ink">
                  {theoryCoverage}%
                </p>
                <p className="text-xs font-semibold text-muted">
                  {t("admin.theoryCoverageMeta", {
                    published: theoryPublished,
                    total: totalSubmodules,
                  })}
                </p>
              </div>
              <Progress
                value={theoryCoverage}
                tone={theoryCoverage >= 80 ? "ok" : theoryCoverage >= 40 ? "brand" : "bad"}
                className="mt-3"
              />
              <p className="mt-2 text-xs font-semibold text-muted">
                {t("admin.theoryWritten", { count: theoryWritten })}
              </p>
            </div>
          </section>

          <section className="card overflow-hidden">
            <PanelHeader
              icon={<ShieldCheck className="size-4" />}
              title={t("admin.platformStatus")}
              action={<ManageLink href="/admin/settings" label={t("admin.manage")} />}
            />
            <ul className="divide-y divide-line">
              <StatusRow label={t("admin.registrationStatus")}>
                <Badge tone={site.registrationEnabled ? "ok" : "bad"}>
                  {site.registrationEnabled ? t("admin.statusOpen") : t("admin.statusClosed")}
                </Badge>
              </StatusRow>
              <StatusRow label={t("admin.maintenanceStatus")}>
                <Badge tone={site.maintenanceMode ? "bad" : "neutral"}>
                  {site.maintenanceMode ? t("admin.statusOn") : t("admin.statusOff")}
                </Badge>
              </StatusRow>
              <StatusRow label={t("admin.announcement")}>
                <Badge tone={site.announcementEnabled ? "brand" : "neutral"}>
                  {site.announcementEnabled ? t("admin.statusOn") : t("admin.statusOff")}
                </Badge>
              </StatusRow>
              <StatusRow label={t("admin.pendingReportsLabel")} href="/admin/reports">
                <Badge tone={openReports > 0 ? "bad" : "neutral"}>{openReports}</Badge>
              </StatusRow>
              <StatusRow label={t("admin.pendingAccessRequestsLabel")}>
                <Badge tone={pendingAccessRequests > 0 ? "brand" : "neutral"}>
                  {pendingAccessRequests}
                </Badge>
              </StatusRow>
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}
