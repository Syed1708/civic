import Link from "next/link";
import { ArrowRight, Clock, GraduationCap, ListChecks } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { getActiveMockTestsGrouped } from "@/lib/exam-configs";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";

export const metadata = { title: "Examen blanc" };

export default async function ExamPage() {
  await requireAuth();
  const lang = await getLang();
  const t = getT(lang);

  const groups = await getActiveMockTestsGrouped();

  return (
    <div className="animate-in space-y-6">
      <header className="mx-auto max-w-3xl">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">{t("exam.title")}</h1>
        <p className="mt-1 text-sm text-muted">{t("exam.choose")}</p>
        <p className="mt-1 text-xs text-muted">{t("exam.skipNote")}</p>
      </header>

      {groups.length === 0 ? (
        <p className="card mx-auto max-w-3xl p-8 text-center text-sm text-muted">
          {t("exam.empty")}
        </p>
      ) : (
        <div className="mx-auto max-w-3xl space-y-6">
          {groups.map(({ examType, config, mockTests }) => {
            const durationMin = Math.round(config.durationSec / 60);
            const passMark = passMarkFor(config.questionCount, config.passRatio);

            return (
              <section key={examType.id} className="space-y-3">
                <div className="flex flex-wrap items-end justify-between gap-3">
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
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs font-semibold text-muted">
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
                </div>

                <ul className="grid gap-2.5 sm:grid-cols-2">
                  {mockTests.map((mockTest) => (
                    <li key={mockTest.id}>
                      <Link
                        href={`/exam/start/${mockTest.id}`}
                        className="card group flex items-center justify-between gap-3 p-4 transition-colors hover:border-brand-300 hover:bg-brand-50/30"
                      >
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink group-hover:text-brand-700">
                            {t("exam.mockNumber", { number: mockTest.order + 1 })}
                          </p>
                          <p className="mt-0.5 text-xs text-muted">
                            {config.questionCount} {t("common.questions")} · {durationMin}{" "}
                            {t("common.minutes")}
                          </p>
                        </div>
                        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700 transition-colors group-hover:bg-brand-700 group-hover:text-white">
                          <ArrowRight className="size-4" />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
