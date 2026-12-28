import Link from "next/link";
import {
  ArrowRight,
  CalendarDays,
  ClipboardCheck,
  Crown,
  Flame,
  LayoutDashboard,
  Repeat2,
  Target,
} from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import {
  getProgressOverview,
  getUserLearningProgress,
  getStreak,
  getDailyCount,
} from "@/lib/progress";
import { getSettings } from "@/lib/settings";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { ModuleIcon } from "@/components/module-icon";
import { PageHeader } from "@/components/page-header";
import { cn, formatRelative } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.dashboard") };
}

export default async function DashboardPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);
  const userId = session.user.id;

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(userId, role);
  const allowedCodes = Object.entries(access.accessible)
    .filter(([, allowed]) => allowed)
    .map(([code]) => code);

  const [overview, streak, dailyCount, settings, learning] = await Promise.all([
    getProgressOverview(userId, lang, allowedCodes),
    getStreak(userId),
    getDailyCount(userId),
    getSettings(userId, lang),
    getUserLearningProgress(userId, allowedCodes),
  ]);

  const goalPct = Math.min(100, Math.round((dailyCount / Math.max(1, settings.dailyGoal)) * 100));

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<LayoutDashboard className="size-5" />}
        title={session.user.name || t("nav.dashboard")}
        subtitle={t("progress.subtitle")}
        actions={
          <Link
            href="/exam"
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-primary-hover"
          >
            <ClipboardCheck className="size-4" />
            {t("exam.start")}
          </Link>
        }
      />

      {!access.hasPremium ? (
        <section className="card flex flex-wrap items-center justify-between gap-4 border-brand-200/80 bg-brand-50/70 p-4 sm:px-5">
          <p className="text-sm font-semibold text-ink">{t("premium.upsellShort")}</p>
          <Link
            href="/premium"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-semibold text-white transition-colors hover:bg-primary-hover"
          >
            <Crown className="size-3.5" />
            {t("premium.cta")}
          </Link>
        </section>
      ) : null}

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={<Target className="size-4" />}
          label={t("progress.accuracy")}
          value={`${overview.overallAccuracy}%`}
          hint={`${overview.distinctSeen} ${t("progress.seen")}`}
        />
        <StatCard
          icon={<Flame className="size-4" />}
          label={t("progress.streak")}
          value={`${streak}`}
          hint={t("progress.days")}
        />
        <StatCard
          icon={<Repeat2 className="size-4" />}
          label={t("progress.due")}
          value={`${overview.dueCount}`}
          hint={t("progress.reviewNow")}
          href="/review"
        />
        <div className="card p-5">
          <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            <CalendarDays className="size-4 text-accent" />
            {t("progress.today")}
          </div>
          <div className="mt-2.5 flex items-baseline gap-1.5 font-display text-[2rem] font-semibold leading-none tracking-tight text-ink tabular-nums">
            {dailyCount}
            <span className="font-sans text-sm font-medium text-muted">/ {settings.dailyGoal}</span>
          </div>
          <Progress value={goalPct} className="mt-4" tone={goalPct >= 100 ? "ok" : "brand"} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {t("progress.byModule")}
            </h2>
            <Link href="/modules" className="text-xs font-semibold text-accent hover:underline">
              {t("nav.modules")}
            </Link>
          </div>
          <ul className="divide-y divide-line">
            {overview.moduleStats.map((stat) => {
              const completion = learning.byModule[stat.code] ?? {
                total: stat.totalQuestions,
                seen: 0,
                mastered: 0,
                percent: 0,
                completedSubmodules: 0,
                totalSubmodules: 0,
                completed: false,
              };

              return (
                <li key={stat.code}>
                  <Link
                    href={`/modules/${stat.code}`}
                    className="flex items-center gap-3.5 px-5 py-3.5 transition-colors hover:bg-brand-50"
                  >
                    <ModuleIcon icon={stat.icon} color={stat.color} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-semibold text-ink">{stat.label}</span>
                        <span
                          className={cn(
                            "shrink-0 text-xs font-semibold tabular-nums",
                            completion.completed ? "text-ok-700" : "text-muted",
                          )}
                        >
                          {completion.percent}%
                        </span>
                      </span>
                      <Progress
                        value={completion.percent}
                        className="mt-2"
                        tone={completion.completed ? "ok" : "brand"}
                      />
                      <span className="mt-1.5 block text-[11px] font-medium text-muted">
                        {t("train.questionsMastered", {
                          done: completion.mastered,
                          total: completion.total,
                        })}{" "}
                        · {t("progress.accuracy")} {stat.accuracy}%
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="card overflow-hidden">
          <div className="border-b border-line px-5 py-3.5">
            <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
              {t("progress.recent")}
            </h2>
          </div>
          {overview.recentAttempts.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">{t("progress.none")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {overview.recentAttempts.map((attempt) => (
                <li key={attempt.id}>
                  <Link
                    href={`/exam/${attempt.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3.5 transition-colors hover:bg-brand-50"
                  >
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold text-ink">
                        {attempt.examType}
                      </span>
                      <span className="block text-xs text-muted">
                        {formatRelative(attempt.startedAt, lang === "fr" ? "fr-FR" : lang)}
                      </span>
                    </span>
                    {attempt.score != null ? (
                      <Badge tone={attempt.passed ? "ok" : "bad"}>
                        {attempt.score}/{attempt.total}
                      </Badge>
                    ) : (
                      <ArrowRight className="size-4 text-muted rtl:rotate-180" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-5 sm:px-6">
        <div>
          <h2 className="text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
            {t("progress.weakAreas")}
          </h2>
          <p className="mt-1.5 text-sm text-ink-soft">
            {overview.moduleStats.length > 0
              ? [...overview.moduleStats]
                  .sort((a, b) => a.accuracy - b.accuracy)
                  .slice(0, 2)
                  .map((s) => s.label)
                  .join(" · ")
              : t("progress.none")}
          </p>
        </div>
        <Link
          href="/review"
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-surface px-4 text-sm font-semibold text-ink transition-colors hover:border-line-strong hover:bg-surface-muted"
        >
          <Repeat2 className="size-4" />
          {t("progress.reviewNow")}
        </Link>
      </section>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  hint,
  href,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  hint: string;
  href?: string;
}) {
  const content = (
    <div className="card h-full p-5 transition-colors hover:border-brand-300">
      <div className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.12em] text-muted">
        <span className="text-accent">{icon}</span>
        {label}
      </div>
      <div className="mt-2.5 font-display text-[2rem] font-semibold leading-none tracking-tight text-ink tabular-nums">
        {value}
      </div>
      <div className="mt-2 text-xs font-medium text-muted">{hint}</div>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
