import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BookOpen, Check, Play } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { getModuleByCode } from "@/lib/content";
import { getUserLearningProgress } from "@/lib/progress";
import { ModuleIcon } from "@/components/module-icon";
import { PremiumLock } from "@/components/premium-lock";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export default async function ModuleDetailPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const session = await requireAuth();
  const { code } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const mod = await getModuleByCode(code, lang);
  if (!mod) notFound();

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  if (!access.accessible[mod.code]) {
    return (
      <div className="animate-in space-y-6">
        <Link
          href="/modules"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {t("common.back")}
        </Link>

        <header className="card overflow-hidden">
          <div className="flex items-start gap-4 p-5">
            <ModuleIcon icon={mod.icon} color={mod.color} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">{mod.label}</h1>
                {mod.isPremium ? <Badge tone="brand">{t("premium.badge")}</Badge> : null}
              </div>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                {mod.description}
              </p>
            </div>
          </div>
        </header>

        <PremiumLock title={mod.label} />
      </div>
    );
  }

  const learning = await getUserLearningProgress(session.user.id);

  const moduleProgress = learning.byModule[mod.code] ?? {
    total: 0,
    seen: 0,
    mastered: 0,
    percent: 0,
    completedSubmodules: 0,
    totalSubmodules: mod.submodules.length,
    completed: false,
  };

  return (
    <div className="animate-in space-y-6">
      <Link
        href="/modules"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        {t("common.back")}
      </Link>

      <header className="card overflow-hidden">
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            <ModuleIcon icon={mod.icon} color={mod.color} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-semibold tracking-tight text-ink">{mod.label}</h1>
                {moduleProgress.completed ? (
                  <Badge tone="ok" className="gap-1">
                    <Check className="size-3.5" />
                    {t("train.completed")}
                  </Badge>
                ) : moduleProgress.seen > 0 ? (
                  <Badge tone="brand">{t("train.inProgress")}</Badge>
                ) : null}
              </div>
              <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted">
                {mod.description}
              </p>
            </div>
          </div>

          <Link
            href={`/practice/${mod.code}`}
            className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary-hover"
          >
            <Play className="size-4" />
            {t("train.start")} · {t("common.all")}
          </Link>
        </div>

        <div className="border-t border-line bg-surface-muted/50 px-5 py-4">
          <div className="flex items-center justify-between gap-3 text-xs font-semibold">
            <span className="text-ink">{t("train.moduleProgress")}</span>
            <span
              className={cn(
                "text-sm font-extrabold",
                moduleProgress.completed ? "text-ok-700" : "text-ink",
              )}
            >
              {moduleProgress.percent}%
            </span>
          </div>
          <Progress
            value={moduleProgress.percent}
            tone={moduleProgress.completed ? "ok" : "brand"}
            className="mt-2"
          />
          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-semibold text-muted">
            <span>
              {t("train.submodulesCompleted", {
                done: moduleProgress.completedSubmodules,
                total: moduleProgress.totalSubmodules,
              })}
            </span>
            <span>
              {t("train.questionsMastered", {
                done: moduleProgress.mastered,
                total: moduleProgress.total,
              })}
            </span>
          </div>
        </div>
      </header>

      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-bold text-ink">{t("train.chooseSubmodule")}</h2>
          <span className="text-xs font-semibold text-muted">
            {t("train.submodulesCompleted", {
              done: moduleProgress.completedSubmodules,
              total: moduleProgress.totalSubmodules,
            })}
          </span>
        </div>

        <ul className="grid gap-3 stagger sm:grid-cols-2">
          {mod.submodules.map((sub) => {
            const subProgress = learning.bySubmodule[sub.code] ?? {
              total: sub.questionCount,
              seen: 0,
              mastered: 0,
              percent: 0,
              completed: false,
              accuracy: 0,
            };
            const actionLabel = subProgress.completed
              ? t("train.restart")
              : subProgress.seen > 0
                ? t("train.continue")
                : t("train.start");

            return (
              <li
                key={sub.code}
                className={cn(
                  "card flex flex-col p-4 transition-colors",
                  subProgress.completed ? "border-ok-500/30" : "hover:border-brand-200",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="truncate text-sm font-bold text-ink">{sub.label}</p>
                      <Badge
                        tone={
                          subProgress.completed
                            ? "ok"
                            : subProgress.seen > 0
                              ? "brand"
                              : "neutral"
                        }
                        className="px-2 py-0 text-[10px]"
                      >
                        {subProgress.completed
                          ? t("train.completed")
                          : subProgress.seen > 0
                            ? t("train.inProgress")
                            : t("train.notStarted")}
                      </Badge>
                    </div>
                    <p className="mt-0.5 text-xs text-muted">
                      {sub.questionCount > 0
                        ? `${sub.questionCount} ${t("common.questions")}`
                        : t("train.empty")}
                    </p>
                  </div>
                  {sub.examQuota > 0 ? (
                    <Badge tone="brand" className="shrink-0">
                      x{sub.examQuota}
                    </Badge>
                  ) : null}
                </div>

                <div className="mt-4">
                  <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                    <span className="text-muted">
                      {t("train.questionsMastered", {
                        done: subProgress.mastered,
                        total: subProgress.total,
                      })}
                    </span>
                    <span className={subProgress.completed ? "text-ok-700" : "text-ink"}>
                      {subProgress.percent}%
                    </span>
                  </div>
                  <Progress
                    value={subProgress.percent}
                    tone={subProgress.completed ? "ok" : "brand"}
                    className="mt-1.5"
                  />
                  {subProgress.seen > 0 ? (
                    <p className="mt-1.5 text-[11px] font-semibold text-muted">
                      {t("progress.accuracy")} {subProgress.accuracy}%
                    </p>
                  ) : null}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2">
                  {sub.hasTheory ? (
                    <Link
                      href={`/modules/${mod.code}/theory/${sub.code}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 text-xs font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50"
                    >
                      <BookOpen className="size-3.5" />
                      {t("nav.theory")}
                    </Link>
                  ) : null}
                  {sub.questionCount > 0 ? (
                    <Link
                      href={`/practice/${mod.code}/${sub.code}`}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-bold transition-colors",
                        subProgress.completed
                          ? "border border-line bg-surface text-ink hover:border-brand-300 hover:bg-brand-50"
                          : "bg-primary text-white hover:bg-primary-hover",
                      )}
                    >
                      <Play className="size-3.5" />
                      {actionLabel}
                    </Link>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
