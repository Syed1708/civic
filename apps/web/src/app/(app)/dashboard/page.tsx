import Link from "next/link";
import { ArrowRight, ClipboardCheck, Crown, Flame, LayoutDashboard, Target, Repeat2 } from "lucide-react";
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
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-brand-700 px-5 text-sm font-bold text-white transition-colors hover:bg-brand-800"
          >
            <ClipboardCheck className="size-4" />
            {t("exam.start")}
          </Link>
        }
      />

      {!access.hasPremium ? (
        <section className="card flex flex-wrap items-center justify-between gap-3 border-brand-200 bg-brand-50/40 p-4">
          <p className="text-sm font-semibold text-ink">{t("premium.upsellShort")}</p>
          <Link
            href="/premium"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-brand-700 px-4 text-xs font-bold text-white hover:bg-brand-800"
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
        <div className="card p-4">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
            <span className="text-brand-600">◎</span>
            {t("progress.today")}
          </div>
          <div className="mt-2 text-2xl font-extrabold tracking-tight text-ink">
            {dailyCount}
            <span className="text-sm font-semibold text-muted"> / {settings.dailyGoal}</span>
          </div>
          <Progress value={goalPct} className="mt-3" tone={goalPct >= 100 ? "ok" : "brand"} />
        </div>
      </section>

      <section className="grid gap-6 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <div className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
            <h2 className="text-sm font-bold text-ink">{t("progress.byModule")}</h2>
            <Link href="/modules" className="text-xs font-bold text-brand-700 hover:underline">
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
                    className="flex items-center gap-3.5 px-5 py-3 transition-colors hover:bg-brand-50/40"
                  >
                    <ModuleIcon icon={stat.icon} color={stat.color} />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-3">
                        <span className="truncate text-sm font-semibold text-ink">{stat.label}</span>
                        <span
                          className={cn(
                            "shrink-0 text-xs font-bold",
                            completion.completed ? "text-ok-700" : "text-muted",
                          )}
                        >
                          {completion.percent}%
                        </span>
                      </span>
                      <Progress
                        value={completion.percent}
                        className="mt-1.5"
                        tone={completion.completed ? "ok" : "brand"}
                      />
                      <span className="mt-1 block text-[11px] font-semibold text-muted">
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
            <h2 className="text-sm font-bold text-ink">{t("progress.recent")}</h2>
          </div>
          {overview.recentAttempts.length === 0 ? (
            <p className="px-5 py-8 text-center text-sm text-muted">{t("progress.none")}</p>
          ) : (
            <ul className="divide-y divide-line">
              {overview.recentAttempts.map((attempt) => (
                <li key={attempt.id}>
                  <Link
                    href={`/exam/${attempt.id}`}
                    className="flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-brand-50/40"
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
                      <ArrowRight className="size-4 text-muted" />
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section className="card flex flex-wrap items-center justify-between gap-4 p-5">
        <div>
          <h2 className="text-sm font-bold text-ink">{t("progress.weakAreas")}</h2>
          <p className="mt-1 text-sm text-muted">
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
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink transition-colors hover:border-brand-300"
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
    <div className="card h-full p-4 transition-colors hover:border-brand-200">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-muted">
        <span className="text-brand-600">{icon}</span>
        {label}
      </div>
      <div className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{value}</div>
      <div className="mt-0.5 text-xs font-semibold text-muted">{hint}</div>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}
