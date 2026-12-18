import Link from "next/link";
import { ArrowRight, BookOpen, Check, Lock } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { getModulesWithCounts } from "@/lib/content";
import { getProgressOverview, getUserLearningProgress } from "@/lib/progress";
import { ModuleIcon } from "@/components/module-icon";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { Progress } from "@/components/ui/progress";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.modules") };
}

export default async function ModulesPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  const allowedCodes = Object.entries(access.accessible)
    .filter(([, allowed]) => allowed)
    .map(([code]) => code);

  const [modules, overview, learning] = await Promise.all([
    getModulesWithCounts(lang),
    getProgressOverview(session.user.id, lang, allowedCodes),
    getUserLearningProgress(session.user.id, allowedCodes),
  ]);

  const accuracyByCode = new Map(overview.moduleStats.map((s) => [s.code, s]));

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<BookOpen className="size-5" />}
        title={t("train.title")}
        subtitle={t("train.subtitle")}
      />

      <ul className="grid gap-4 stagger sm:grid-cols-2 xl:grid-cols-3">
        {modules.map((mod) => {
          const locked = !access.accessible[mod.code];
          const stat = accuracyByCode.get(mod.code);
          const completion = learning.byModule[mod.code] ?? {
            total: mod.questionCount,
            seen: 0,
            mastered: 0,
            percent: 0,
            completedSubmodules: 0,
            totalSubmodules: mod.submodules.length,
            completed: false,
          };
          const accuracy = stat?.accuracy ?? 0;

          return (
            <li key={mod.code}>
              <Link
                href={`/modules/${mod.code}`}
                className="card lift group flex h-full flex-col p-5"
              >
                <div className="flex items-start gap-3.5">
                  <ModuleIcon icon={mod.icon} color={mod.color} />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-[15px] font-bold leading-snug text-ink">{mod.label}</h2>
                      {locked ? (
                        <Badge tone="brand" className="gap-1 px-2 py-0 text-[10px]">
                          <Lock className="size-3" />
                          {t("premium.badge")}
                        </Badge>
                      ) : completion.completed ? (
                        <Badge tone="ok" className="gap-1 px-2 py-0 text-[10px]">
                          <Check className="size-3" />
                          {t("train.completed")}
                        </Badge>
                      ) : completion.seen > 0 ? (
                        <Badge tone="brand" className="px-2 py-0 text-[10px]">
                          {t("train.inProgress")}
                        </Badge>
                      ) : null}
                    </div>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
                      {mod.description}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-stone-300 transition-all group-hover:translate-x-0.5 group-hover:text-brand-600" />
                </div>

                {locked ? (
                  <p className="mt-5 text-xs font-semibold text-brand-700">
                    {t("premium.lockedCardHint")}
                  </p>
                ) : (
                  <div className="mt-5 space-y-2">
                    <div className="flex items-center justify-between gap-3 text-xs font-semibold">
                      <span className="text-muted">
                        {t("train.submodulesCompleted", {
                          done: completion.completedSubmodules,
                          total: completion.totalSubmodules,
                        })}
                      </span>
                      <span className={completion.completed ? "text-ok-700" : "text-ink"}>
                        {completion.percent}%
                      </span>
                    </div>
                    <Progress
                      value={completion.percent}
                      tone={completion.completed ? "ok" : "brand"}
                    />
                    <div className="flex items-center justify-between gap-3 text-[11px] font-semibold text-muted">
                      <span>
                        {t("train.questionsMastered", {
                          done: completion.mastered,
                          total: completion.total,
                        })}
                      </span>
                      <span>
                        {t("progress.accuracy")} {accuracy}%
                      </span>
                    </div>
                  </div>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
