import Link from "next/link";
import { ArrowRight, ClipboardCheck, Clock, GraduationCap, ListChecks } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { pickLabel } from "@/lib/labels";
import { getActiveMockTestsGrouped, getLatestMockTestAttempts } from "@/lib/exam-configs";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";
import { Badge } from "@/components/ui/badge";
import { PageHeader } from "@/components/page-header";
import { PremiumLock } from "@/components/premium-lock";
import { formatPoints } from "@/lib/utils";

export async function generateMetadata() {
  const lang = await getLang();
  const t = getT(lang);
  return { title: t("nav.exam") };
}

export default async function ExamPage() {
  const session = await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  if (!access.hasPremium) {
    return (
      <div className="animate-in space-y-6">
        <PageHeader
          icon={<ClipboardCheck className="size-5" />}
          title={t("exam.title")}
          subtitle={t("exam.choose")}
        />
        <PremiumLock title={t("exam.title")} description={t("premium.examLockedBody")} />
      </div>
    );
  }

  const [groups, latestAttempts] = await Promise.all([
    getActiveMockTestsGrouped(),
    getLatestMockTestAttempts(session.user.id),
  ]);

  const totalTests = groups.reduce((sum, group) => sum + group.mockTests.length, 0);

  return (
    <div className="animate-in space-y-6">
      <PageHeader
        icon={<ClipboardCheck className="size-5" />}
        title={t("exam.title")}
        subtitle={`${t("exam.choose")} · ${t("exam.skipNote")}`}
        actions={
          totalTests > 0 ? (
            <Badge tone="brand">{t("exam.testsCount", { count: totalTests })}</Badge>
          ) : null
        }
      />

      {groups.length === 0 ? (
        <p className="card p-8 text-center text-sm text-muted">{t("exam.empty")}</p>
      ) : (
        <div className="space-y-4">
          {groups.map(({ examType, config, mockTests }) => {
            const durationMin = Math.round(config.durationSec / 60);
            const passMark = passMarkFor(config.questionCount, config.passRatio);

            return (
              <section key={examType.id} className="card p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-lg font-extrabold tracking-tight text-ink">
                        {pickLabel(lang, examType)}
                      </h2>
                      <span className="rounded-full border border-line bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-muted">
                        {examType.code}
                      </span>
                      <span className="rounded-full border border-line bg-white px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-muted">
                        {examType.minLevel}
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <ListChecks className="size-3.5" />
                        {config.questionCount} {t("common.questions")}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="size-3.5" />
                        {durationMin} {t("common.minutes")}
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <GraduationCap className="size-3.5" />
                        {t("exam.passMark", {
                          pass: passMark,
                          total: config.questionCount,
                          percent: Math.round(config.passRatio * 100),
                        })}
                      </span>
                    </div>
                  </div>
                  <Badge tone="neutral">{t("exam.testsCount", { count: mockTests.length })}</Badge>
                </div>

                <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                  {mockTests.map((mockTest) => {
                    const last = latestAttempts.get(mockTest.id);
                    return (
                      <li key={mockTest.id}>
                        <Link
                          href={`/exam/start/${mockTest.id}`}
                          className="group flex h-full items-center gap-3 rounded-xl border border-line bg-stone-50/40 p-3.5 transition-all hover:border-brand-300 hover:bg-brand-50/40"
                        >
                          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white font-mono text-xs font-extrabold text-brand-800 ring-1 ring-brand-100 transition-colors group-hover:bg-brand-700 group-hover:text-white group-hover:ring-brand-700">
                            #{mockTest.order + 1}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-sm font-bold text-ink group-hover:text-brand-700">
                              {t("exam.mockNumber", { number: mockTest.order + 1 })}
                            </span>
                            <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-muted">
                              <span className="inline-flex items-center gap-1">
                                <ListChecks className="size-3" />
                                {config.questionCount} {t("common.questions")}
                              </span>
                              <span className="inline-flex items-center gap-1">
                                <Clock className="size-3" />
                                {durationMin} {t("common.minutes")}
                              </span>
                            </span>
                            {last ? (
                              <span className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                                <Badge
                                  tone={last.passed ? "ok" : "bad"}
                                  className="px-2 py-0 text-[10px]"
                                >
                                  {formatPoints(last.score ?? 0)}/{formatPoints(last.total)}
                                </Badge>
                                <span className={last.passed ? "text-ok-700" : "text-bad-700"}>
                                  {last.passed ? t("exam.passed") : t("exam.failed")}
                                </span>
                              </span>
                            ) : null}
                          </span>
                          <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white text-brand-700 ring-1 ring-line transition-colors group-hover:bg-brand-700 group-hover:text-white group-hover:ring-brand-700">
                            <ArrowRight className="size-4" />
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
