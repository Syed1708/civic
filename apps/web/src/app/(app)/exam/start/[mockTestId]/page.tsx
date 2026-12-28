import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, ClipboardCheck } from "lucide-react";
import { prisma } from "@civic/db";
import { createSession, type ExamSession } from "@civic/core";
import { requireAuth } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { getT } from "@/lib/i18n";
import { getModuleAccessMap } from "@/lib/access";
import { pickLabel } from "@/lib/labels";
import { getActiveMockTest } from "@/lib/exam-configs";
import { getMockTestQuestions } from "@/lib/content";
import {
  applyOptionOrders,
  isAttemptOpen,
  isExamSession,
  readDurationSec,
} from "@/lib/exam-session";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";
import { ExamRunner } from "@/components/exam-runner";
import { PageHeader } from "@/components/page-header";

export default async function MockTestStartPage({
  params,
}: {
  params: Promise<{ mockTestId: string }>;
}) {
  const session = await requireAuth();
  const { mockTestId } = await params;
  const lang = await getLang();
  const t = getT(lang);

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  if (!access.hasPremium) redirect("/premium");

  const mockTest = await getActiveMockTest(mockTestId);
  if (!mockTest) notFound();

  const baseQuestions = await getMockTestQuestions(mockTest.id);
  if (baseQuestions.length === 0) notFound();

  const { examConfig } = mockTest;
  const examLabel = t("exam.mockNumber", { number: mockTest.order + 1 });
  const passMark = passMarkFor(examConfig.questionCount, examConfig.passRatio);

  let questions = baseQuestions;
  let resumed: { attemptId: string; session: ExamSession } | undefined;

  const unfinished = await prisma.attempt.findFirst({
    where: { userId: session.user.id, mockTestId: mockTest.id, mode: "EXAM", finishedAt: null },
    orderBy: { startedAt: "desc" },
  });
  if (unfinished) {
    const config =
      unfinished.config && typeof unfinished.config === "object" && !Array.isArray(unfinished.config)
        ? (unfinished.config as Record<string, unknown>)
        : {};
    const durationSec = readDurationSec(config) ?? examConfig.durationSec;
    if (isAttemptOpen(unfinished.startedAt.getTime(), durationSec)) {
      const restoredSession =
        (isExamSession(config.session) ? config.session : null) ??
        createSession(
          baseQuestions.map((q) => q.id),
          { durationSec, now: unfinished.startedAt.getTime() },
        );
      resumed = { attemptId: unfinished.id, session: restoredSession };
      questions = applyOptionOrders(baseQuestions, config.optionOrders);
    }
  }

  return (
    <div className="animate-in space-y-5">
      <Link
        href="/exam"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-muted hover:text-ink"
      >
        <ArrowLeft className="size-3.5" />
        {t("nav.exam")}
      </Link>

      <PageHeader
        icon={<ClipboardCheck className="size-5" />}
        title={examLabel}
        subtitle={`${pickLabel(lang, examConfig.examType)} · ${examConfig.questionCount} ${t("common.questions")} · ${Math.round(examConfig.durationSec / 60)} ${t("common.minutes")}`}
      />

      <ExamRunner
        questions={questions}
        mockTestId={mockTest.id}
        durationSec={examConfig.durationSec}
        examLabel={examLabel}
        passMark={passMark}
        resumed={resumed}
      />
    </div>
  );
}
