import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModulesWithCounts } from "@/lib/content";
import { getProgressOverview } from "@/lib/progress";
import { ModuleIcon } from "@/components/module-icon";
import { Progress } from "@/components/ui/progress";

export const metadata = { title: "Modules" };

export default async function ModulesPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const [modules, overview] = await Promise.all([
    getModulesWithCounts(lang),
    getProgressOverview(session.user.id, lang),
  ]);

  const accuracyByCode = new Map(overview.moduleStats.map((s) => [s.code, s]));

  return (
    <div className="animate-in space-y-6">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("train.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("train.subtitle")}</p>
      </header>

      <ul className="grid gap-4 stagger sm:grid-cols-2">
        {modules.map((mod) => {
          const stat = accuracyByCode.get(mod.code);
          return (
            <li key={mod.code}>
              <Link href={`/modules/${mod.code}`} className="card lift block p-5">
                <div className="flex items-start gap-3.5">
                  <ModuleIcon icon={mod.icon} color={mod.color} />
                  <div className="min-w-0 flex-1">
                    <h2 className="text-[15px] font-bold leading-snug text-ink">{mod.label}</h2>
                    <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
                      {mod.description}
                    </p>
                  </div>
                  <ArrowRight className="mt-1 size-4 shrink-0 text-stone-300" />
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 text-xs font-semibold">
                  <span className="text-muted">
                    {mod.questionCount} {t("common.questions")} · {mod.submodules.length}{" "}
                    {t("train.chooseSubmodule").toLowerCase()}
                  </span>
                  <span className="text-ink">{stat?.accuracy ?? 0}%</span>
                </div>
                <Progress
                  value={stat?.accuracy ?? 0}
                  className="mt-1.5"
                  tone={
                    (stat?.accuracy ?? 0) >= 80 ? "ok" : (stat?.accuracy ?? 0) >= 50 ? "brand" : "bad"
                  }
                />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
