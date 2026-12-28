import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { hasPremiumAccess } from "@/lib/access";
import { getActiveMockTest } from "@/lib/exam-configs";
import { getMockTestQuestions } from "@/lib/content";
import { readDurationSec, sanitizeOptionOrders } from "@/lib/exam-session";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const role = (session.user as { role?: string }).role;
  if (!(await hasPremiumAccess(session.user.id, role))) {
    return NextResponse.json({ error: "premium_required" }, { status: 403 });
  }

  let body: { mockTestId?: string; optionOrders?: unknown };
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

  const { examConfig } = mockTest;
  const now = Date.now();

  const unfinished = await prisma.attempt.findMany({
    where: { userId: session.user.id, mode: "EXAM", finishedAt: null },
    orderBy: { startedAt: "desc" },
  });

  const expiredIds: string[] = [];
  for (const attempt of unfinished) {
    const durationSec = readDurationSec(attempt.config) ?? examConfig.durationSec;
    const stillOpen = attempt.startedAt.getTime() + durationSec * 1000 > now;
    if (!stillOpen) {
      expiredIds.push(attempt.id);
      continue;
    }
    if (attempt.mockTestId === mockTest.id) {
      return NextResponse.json({
        attemptId: attempt.id,
        startedAt: attempt.startedAt.toISOString(),
        resumed: true,
      });
    }
  }

  if (expiredIds.length > 0) {
    await prisma.attempt.deleteMany({ where: { id: { in: expiredIds } } });
  }

  const optionOrders = sanitizeOptionOrders(body.optionOrders, examQuestions);
  const attempt = await prisma.attempt.create({
    data: {
      userId: session.user.id,
      examTypeId: examConfig.examTypeId,
      mockTestId: mockTest.id,
      mode: "EXAM",
      startedAt: new Date(now),
      finishedAt: null,
      total: examQuestions.length,
      config: {
        mockTestId: mockTest.id,
        mockTestNumber: mockTest.order + 1,
        examTypeCode: examConfig.examType.code,
        questionCount: examConfig.questionCount,
        durationSec: examConfig.durationSec,
        passRatio: examConfig.passRatio,
        optionOrders,
      },
      questions: {
        create: examQuestions.map((question, position) => ({
          questionId: question.id,
          position,
        })),
      },
    },
  });

  return NextResponse.json({
    attemptId: attempt.id,
    startedAt: attempt.startedAt.toISOString(),
    resumed: false,
  });
}
