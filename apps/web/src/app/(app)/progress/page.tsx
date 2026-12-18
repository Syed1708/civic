import Link from "next/link";
import { Crown, LineChart } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { getProgressOverview, getStreak, getDailyCount } from "@/lib/progress";
import { getSettings } from "@/lib/settings";
import { ModuleIcon } from "@/components/module-icon";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { formatRelative } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.progress") };
}

export default async function ProgressPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  const allowedCodes = Object.entries(access.accessible)
    .filter(([, allowed]) => allowed)
    .map(([code]) => code);

  const [overview, streak, dailyCount, settings] = await Promise.all([
    getProgressOverview(session.user.id, lang, allowedCodes),
    getStreak(session.user.id),
    getDailyCount(session.user.id),
    getSettings(session.user.id, lang),
  ]);

  const dateLocale = lang === "fr" ? "fr-FR" : lang === "ar" ? "ar" : lang === "bn" ? "bn-BD" : "en-GB";

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<LineChart className="size-5" />}
        title={t("progress.title")}
        subtitle={t("progress.subtitle")}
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
        <Metric label={t("progress.overall")} value={`${overview.overallAccuracy}%`} />
        <Metric label={t("progress.seen")} value={`${overview.distinctSeen}`} />
        <Metric label={t("progress.streak")} value={`${streak} ${t("progress.days")}`} />
        <Metric
          label={t("progress.today")}
          value={`${dailyCount}/${settings.dailyGoal}`}
          hint={t("progress.goal")}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-2 xl:items-start">
      <section className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-bold text-ink">{t("progress.byModule")}</h2>
          <Link href="/review" className="text-xs font-bold text-brand-700 hover:underline">
            {t("progress.due")}: {overview.dueCount}
          </Link>
        </div>
        <ul className="divide-y divide-line">
          {overview.moduleStats.map((stat) => (
            <li key={stat.code} className="flex items-center gap-3.5 px-5 py-3.5">
              <ModuleIcon icon={stat.icon} color={stat.color} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="truncate text-sm font-semibold text-ink">{stat.label}</span>
                  <span className="shrink-0 text-xs font-bold text-muted">
                    {stat.correct}/{stat.answered || 0}
                  </span>
                </div>
                <Progress
                  value={stat.accuracy}
                  className="mt-1.5"
                  tone={stat.accuracy >= 80 ? "ok" : stat.accuracy >= 50 ? "brand" : "bad"}
                />
                <p className="mt-1 text-[11px] text-muted">
                  {stat.accuracy}% · {stat.totalQuestions} {t("common.questions")}
                </p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="card overflow-hidden">
        <h2 className="border-b border-line px-5 py-3.5 text-sm font-bold text-ink">
          {t("progress.recent")}
        </h2>
        {overview.recentAttempts.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-muted">{t("progress.none")}</p>
        ) : (
          <ul className="divide-y divide-line">
            {overview.recentAttempts.map((attempt) => (
              <li key={attempt.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0">
                  <Link
                    href={`/exam/${attempt.id}`}
                    className="block truncate text-sm font-semibold text-ink hover:text-brand-700"
                  >
                    {attempt.examType}
                  </Link>
                  <span className="text-xs text-muted">
                    {formatRelative(attempt.startedAt, dateLocale)}
                  </span>
                </div>
                <Badge
                  tone={
                    attempt.passed
                      ? "ok"
                      : attempt.total > 0 && attempt.score / attempt.total >= 0.6
                        ? "brand"
                        : "bad"
                  }
                >
                  {attempt.score}/{attempt.total}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>
      </div>
    </div>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-bold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1.5 text-2xl font-extrabold tracking-tight text-ink">{value}</p>
      {hint ? <p className="mt-0.5 text-xs font-semibold text-muted">{hint}</p> : null}
    </div>
  );
}
