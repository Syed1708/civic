import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { createSession } from "@civic/core";
import type { ExamPrepPayload } from "@civic/core";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";
import { getMockTestQuestions } from "@/lib/content";
import { getActiveMockTest } from "@/lib/exam-configs";
import {
  applyOptionOrders,
  isAttemptOpen,
  isExamSession,
  readDurationSec,
} from "@/lib/exam-session";
import { pickLabel } from "@/lib/labels";
import { jsonError, requireMobileContext } from "@/lib/mobile-api";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ mockTestId: string }> },
) {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);
  if (!ctx.access.hasPremium) return jsonError("premium_required", 403);

  const { mockTestId } = await params;
  const mockTest = await getActiveMockTest(mockTestId);
  if (!mockTest) return jsonError("invalid mock test", 400);

  const baseQuestions = await getMockTestQuestions(mockTest.id);
  if (baseQuestions.length === 0) return jsonError("no questions", 400);

  const examConfig = mockTest.examConfig;
  const passMark = passMarkFor(examConfig.questionCount, examConfig.passRatio);

  let questions = baseQuestions;
  let resume: ExamPrepPayload["resume"] = null;

  const unfinished = await prisma.attempt.findFirst({
    where: {
      userId: ctx.userId,
      mockTestId: mockTest.id,
      mode: "EXAM",
      finishedAt: null,
    },
    orderBy: { startedAt: "desc" },
  });
  if (unfinished) {
    const config =
      unfinished.config &&
      typeof unfinished.config === "object" &&
      !Array.isArray(unfinished.config)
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
      resume = {
        attemptId: unfinished.id,
        startedAt: unfinished.startedAt.toISOString(),
        session: restoredSession,
      };
      questions = applyOptionOrders(baseQuestions, config.optionOrders);
    }
  }

  const payload: ExamPrepPayload = {
    mockTest: {
      id: mockTest.id,
      number: mockTest.order + 1,
      examTypeCode: examConfig.examType.code,
      examTypeLabel: pickLabel(ctx.lang, examConfig.examType),
      config: {
        questionCount: examConfig.questionCount,
        durationSec: examConfig.durationSec,
        passRatio: examConfig.passRatio,
        passMark,
      },
    },
    questions,
    resume,
  };

  return NextResponse.json(payload);
}
