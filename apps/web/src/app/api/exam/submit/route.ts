import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { hasPremiumAccess } from "@/lib/access";
import { getActiveMockTest } from "@/lib/exam-configs";
import { getMockTestQuestions } from "@/lib/content";
import { scoreExam } from "@civic/core";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (!(await hasPremiumAccess(session.user.id, role))) {
    return NextResponse.json({ error: "premium_required" }, { status: 403 });
  }

  let body: {
    mockTestId?: string;
    answers?: Record<string, string[]>;
    attemptId?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (typeof body.mockTestId !== "string" || !body.mockTestId) {
    return NextResponse.json({ error: "missing mock test" }, { status: 400 });
  }

  const mockTest = await getActiveMockTest(body.mockTestId);
  if (!mockTest) {
    return NextResponse.json({ error: "invalid mock test" }, { status: 400 });
  }

  const examQuestions = await getMockTestQuestions(mockTest.id);
  if (examQuestions.length === 0) {
    return NextResponse.json({ error: "no questions" }, { status: 400 });
  }

  const attemptId = typeof body.attemptId === "string" && body.attemptId ? body.attemptId : null;
  const existingAttempt = attemptId
    ? await prisma.attempt.findUnique({ where: { id: attemptId } })
    : null;
  if (attemptId && !existingAttempt) {
    return NextResponse.json({ error: "invalid attempt" }, { status: 400 });
  }
  if (existingAttempt) {
    if (existingAttempt.userId !== session.user.id) {
      return NextResponse.json({ error: "forbidden" }, { status: 403 });
    }
    if (existingAttempt.mockTestId !== mockTest.id) {
      return NextResponse.json({ error: "invalid mock test" }, { status: 400 });
    }
    if (existingAttempt.finishedAt !== null) {
      return NextResponse.json(
        { error: "already_submitted", attemptId: existingAttempt.id },
        { status: 409 },
      );
    }
  }

  const answers = body.answers ?? {};
  const { examConfig } = mockTest;
  const result = scoreExam(examQuestions, answers, {
    passRatio: examConfig.passRatio,
  });

  const snapshot = {
    mockTestId: mockTest.id,
    mockTestNumber: mockTest.order + 1,
    examTypeCode: examConfig.examType.code,
    questionCount: examConfig.questionCount,
    durationSec: examConfig.durationSec,
    passRatio: examConfig.passRatio,
  };

  const answerRows = result.answers.map((answer, position) => ({
    questionId: answer.questionId,
    optionId: answer.optionIds[0] ?? null,
    optionIds: answer.optionIds,
    position,
    isCorrect: answer.isCorrect,
    points: answer.points,
    weight: answer.weight,
  }));

  const attempt = existingAttempt
    ? await prisma.attempt.update({
        where: { id: existingAttempt.id },
        data: {
          finishedAt: new Date(),
          score: result.earned,
          total: result.points,
          passed: result.passed,
          config: snapshot,
          answers: { create: answerRows },
        },
      })
    : await prisma.attempt.create({
        data: {
          userId: session.user.id,
          examTypeId: examConfig.examTypeId,
          mockTestId: mockTest.id,
          mode: "EXAM",
          finishedAt: new Date(),
          score: result.earned,
          total: result.points,
          passed: result.passed,
          config: snapshot,
          questions: {
            create: examQuestions.map((question, position) => ({
              questionId: question.id,
              position,
            })),
          },
          answers: { create: answerRows },
        },
      });

  // Update per-question progress for the SRS queue.
  for (const answer of result.answers) {
    if (answer.optionIds.length === 0) continue;
    const question = examQuestions.find((q) => q.id === answer.questionId);
    if (!question) continue;

    await prisma.progress.upsert({
      where: { userId_questionId: { userId: session.user.id, questionId: answer.questionId } },
      create: {
        userId: session.user.id,
        questionId: answer.questionId,
        seenCount: 1,
        correctCount: answer.isCorrect ? 1 : 0,
        incorrectCount: answer.isCorrect ? 0 : 1,
        lastSeenAt: new Date(),
        nextReviewAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      },
      update: {
        seenCount: { increment: 1 },
        correctCount: answer.isCorrect ? { increment: 1 } : undefined,
        incorrectCount: answer.isCorrect ? undefined : { increment: 1 },
        lastSeenAt: new Date(),
      },
    });
  }

  return NextResponse.json({
    attemptId: attempt.id,
    correct: result.correct,
    total: result.points,
    points: result.earned,
    passed: result.passed,
  });
}
