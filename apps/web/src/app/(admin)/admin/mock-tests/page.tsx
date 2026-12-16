import Link from "next/link";
import { ArrowRight, ClipboardList } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { getExamTypesWithConfigs } from "@/lib/exam-configs";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("admin.nav.mockTests") };
}

export default async function AdminMockTestsPage() {
  const lang = await getLang();
  const t = getT(lang);
  const examTypes = await getExamTypesWithConfigs();

  return (
    <div className="animate-in space-y-5">
      <PageHeader
        icon={<ClipboardList className="size-5" />}
        title={t("admin.nav.mockTests")}
        subtitle={t("admin.mockTestsSubtitle")}
      />

      {examTypes.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">
          {t("admin.noExamTypes")}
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
                          {config.isActive ? t("common.active") : t("common.inactive")}
                        </Badge>
                      ) : null}
                    </div>

                    {config ? (
                      <>
                        <p className="mt-1.5 text-xs font-semibold text-muted">
                          {t("admin.mockTestSummary", {
                            questions: config.questionCount,
                            minutes: Math.round(config.durationSec / 60),
                            pass: passMarkFor(config.questionCount, config.passRatio),
                            total: config.questionCount,
                            percent: Math.round(config.passRatio * 100),
                          })}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-stone-50 px-2.5 py-1 font-semibold text-ink-soft">
                            <ClipboardList className="size-3.5 text-muted" />
                            {t("admin.mockTestsCount", { count: totalTests })}
                          </span>
                          <span className="inline-flex items-center gap-1.5 rounded-lg border border-green-200 bg-ok-50 px-2.5 py-1 font-semibold text-ok-700">
                            <span className="size-1.5 rounded-full bg-ok-500" />
                            {t("admin.activeCount", { count: activeTests })}
                          </span>
                          {totalTests === 0 ? (
                            <span className="text-muted">{t("admin.noTestsYet")}</span>
                          ) : null}
                        </div>
                      </>
                    ) : (
                      <p className="mt-1.5 text-xs font-semibold text-amber-700">
                        {t("admin.noConfigDefaults")}
                      </p>
                    )}
                  </div>

                  <Link
                    href={`/admin/mock-tests/${examType.id}`}
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-line bg-white px-4 text-sm font-bold text-ink transition-colors hover:border-brand-300 hover:bg-brand-50/40"
                  >
                    {t("admin.manage")}
                    <ArrowRight className="size-4" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      <p className="text-xs text-muted">
        <Link href="/admin/submodules" className="font-bold text-brand-700 hover:underline">
          {t("admin.nav.submodules")}
        </Link>{" "}
        · {t("admin.quotasNote")}
      </p>
    </div>
  );
}
