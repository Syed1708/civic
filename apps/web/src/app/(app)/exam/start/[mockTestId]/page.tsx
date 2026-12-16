import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { pickLabel } from "@/lib/labels";
import { getActiveMockTest } from "@/lib/exam-configs";
import { getMockTestQuestions } from "@/lib/content";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";
import { ExamRunner } from "@/components/exam-runner";

export default async function MockTestStartPage({
  params,
}: {
  params: Promise<{ mockTestId: string }>;
}) {
  await requireAuth();
  const { mockTestId } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const mockTest = await getActiveMockTest(mockTestId);
  if (!mockTest) notFound();

  const questions = await getMockTestQuestions(mockTest.id);
  if (questions.length === 0) notFound();

  const { examConfig } = mockTest;
  const examLabel = t("exam.mockNumber", { number: mockTest.order + 1 });
  const passMark = passMarkFor(examConfig.questionCount, examConfig.passRatio);

  return (
    <div className="animate-in space-y-5">
      <header className="mx-auto max-w-2xl">
        <Link
          href="/exam"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
        >
          <ArrowLeft className="size-3.5" />
          {t("nav.exam")}
        </Link>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-ink">{examLabel}</h1>
        <p className="mt-1 text-sm text-muted">
          {pickLabel(lang, examConfig.examType)} · {examConfig.questionCount}{" "}
          {t("common.questions")} · {Math.round(examConfig.durationSec / 60)}{" "}
          {t("common.minutes")}
        </p>
      </header>

      <ExamRunner
        questions={questions}
        mockTestId={mockTest.id}
        durationSec={examConfig.durationSec}
        examLabel={examLabel}
        passMark={passMark}
      />
    </div>
  );
}
