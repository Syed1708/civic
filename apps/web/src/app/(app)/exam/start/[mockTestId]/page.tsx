import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { getSettings } from "@/lib/settings";
import { getActiveMockTest } from "@/lib/exam-configs";
import { getMockTestQuestions } from "@/lib/content";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";
import { ExamRunner } from "@/components/exam-runner";

export const metadata = { title: "Examen blanc" };

export default async function ExamStartPage({
  params,
}: {
  params: Promise<{ mockTestId: string }>;
}) {
  const session = await requireAuth();
  const { mockTestId } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const mockTest = await getActiveMockTest(mockTestId);
  if (!mockTest) notFound();

  const [questions, settings] = await Promise.all([
    getMockTestQuestions(mockTest.id),
    getSettings(session.user.id, lang),
  ]);
  if (questions.length === 0) notFound();

  const { examConfig } = mockTest;
  const durationMin = Math.round(examConfig.durationSec / 60);
  const passMark = passMarkFor(examConfig.questionCount, examConfig.passRatio);
  const number = mockTest.order + 1;

  return (
    <div className="animate-in space-y-5">
      <header className="mx-auto max-w-2xl">
        <h1 className="text-2xl font-extrabold tracking-tight text-ink">
          {t("exam.mockNumber", { number })}
        </h1>
        <p className="mt-1 text-sm text-muted">
          {pickLabel(lang, examConfig.examType)} · {questions.length} {t("common.questions")} ·{" "}
          {durationMin} {t("common.minutes")}
        </p>
        <p className="mt-1 text-xs text-muted">
          {t("exam.passMark", {
            pass: passMark,
            total: examConfig.questionCount,
            percent: Math.round(examConfig.passRatio * 100),
          })}
        </p>
        <p className="mt-1 text-xs text-muted">{t("exam.skipNote")}</p>
      </header>

      <ExamRunner
        questions={questions}
        lang={lang}
        settings={{
          uiLanguage: settings.uiLanguage,
          questionLanguage: settings.questionLanguage,
          showFrench: settings.showFrench,
          showTranslation: settings.showTranslation,
        }}
        mockTestId={mockTest.id}
        durationSec={examConfig.durationSec}
      />
    </div>
  );
}
