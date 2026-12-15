import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getLang } from "@/lib/lang";
import { pickLabel } from "@/lib/labels";
import { getExamTypesWithConfigs } from "@/lib/exam-configs";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";

export const metadata = { title: "Examens blancs" };

export default async function AdminMockTestsPage() {
  const lang = await getLang();
  const examTypes = await getExamTypesWithConfigs();

  return (
    <div className="animate-in space-y-5">
      <header>
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">Examens blancs</h1>
        <p className="mt-1 text-sm text-muted">
          Configurez chaque type d&apos;examen puis gérez son catalogue d&apos;examens blancs
          numérotés. Les quotas par sous-module sont mis à l&apos;échelle automatiquement.
        </p>
      </header>

      {examTypes.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          Aucun type d&apos;examen pour le moment.
        </p>
      ) : (
        <ul className="space-y-3">
          {examTypes.map((examType) => {
            const config = examType.config;
            const totalTests = config?._count.mockTests ?? 0;
            const activeTests = config?.mockTests.filter((mockTest) => mockTest.isActive).length ?? 0;

            return (
              <li key={examType.id} className="card p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/mock-tests/${examType.id}`}
                        className="text-base font-extrabold tracking-tight text-ink hover:text-brand-700"
                      >
                        {pickLabel(lang, examType)}
                      </Link>
                      <Badge tone="neutral" className="font-mono text-[10px]">
                        {examType.code}
                      </Badge>
                      <Badge tone="neutral" className="text-[10px] uppercase">
                        {examType.minLevel}
                      </Badge>
                      {config ? (
                        <Badge tone={config.isActive ? "ok" : "neutral"} className="text-[10px] uppercase">
                          {config.isActive ? "Actif" : "Inactif"}
                        </Badge>
                      ) : null}
                    </div>

                    {config ? (
                      <>
                        <p className="mt-1.5 text-xs font-semibold text-muted">
                          {config.questionCount} question(s) · {Math.round(config.durationSec / 60)}{" "}
                          min · réussite {passMarkFor(config.questionCount, config.passRatio)}/
                          {config.questionCount} ({Math.round(config.passRatio * 100)} %)
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-stone-50 px-2.5 py-1 font-semibold text-ink-soft">
                            <ClipboardList className="size-3.5 text-muted" />
                            {totalTests} examen(s) blanc(s)
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 bg-ok-50 px-2.5 py-1 font-semibold text-ok-700">
                            <span className="size-1.5 rounded-full bg-ok-500" />
                            {activeTests} actif(s)
                          </span>
                          {totalTests === 0 ? (
                            <span className="text-muted">Aucun examen généré pour l&apos;instant.</span>
                          ) : null}
                        </div>
                      </>
                    ) : (
                      <p className="mt-1.5 text-xs font-semibold text-amber-700">
                        Aucune configuration — valeurs par défaut utilisées.
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/admin/mock-tests/${examType.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    Gérer
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-xs text-muted">
        Les quotas par sous-module sont définis dans{" "}
        <Link href="/admin/submodules" className="font-bold text-brand-700 hover:underline">
          Sous-modules
        </Link>{" "}
        et mis à l&apos;échelle automatiquement selon le nombre de questions.
      </p>
    </div>
  );
}
