import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { qualityFromAnswer, scheduleReview } from "@civic/core";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { questionId?: string; optionId?: string | null; elapsedMs?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const { questionId, optionId } = body;
  if (!questionId) {
    return NextResponse.json({ error: "questionId required" }, { status: 400 });
  }

  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      options: true,
      submodules: { include: { submodule: { select: { moduleId: true } } } },
    },
  });

  if (!question) {
    return NextResponse.json({ error: "question not found" }, { status: 404 });
  }

  const correctOption = question.options.find((option) => option.isCorrect);
  const isCorrect = Boolean(optionId && correctOption && optionId === correctOption.id);
  const moduleId = question.submodules[0]?.submodule.moduleId ?? null;

  const existing = await prisma.progress.findUnique({
    where: { userId_questionId: { userId: session.user.id, questionId } },
  });

  const scheduled = scheduleReview(
    {
      easeFactor: existing?.easeFactor ?? 2.5,
      interval: existing?.interval ?? 0,
      repetitions: existing?.repetitions ?? 0,
      nextReviewAt: existing?.nextReviewAt ?? null,
    },
    qualityFromAnswer(isCorrect, body.elapsedMs ?? 15_000),
  );

  await prisma.progress.upsert({
    where: { userId_questionId: { userId: session.user.id, questionId } },
    create: {
      userId: session.user.id,
      questionId,
      moduleId,
      seenCount: 1,
      correctCount: isCorrect ? 1 : 0,
      incorrectCount: isCorrect ? 0 : 1,
      easeFactor: scheduled.easeFactor,
      interval: scheduled.interval,
      repetitions: scheduled.repetitions,
      nextReviewAt: scheduled.nextReviewAt,
      lastSeenAt: new Date(),
    },
    update: {
      moduleId,
      seenCount: { increment: 1 },
      correctCount: isCorrect ? { increment: 1 } : undefined,
      incorrectCount: isCorrect ? undefined : { increment: 1 },
      easeFactor: scheduled.easeFactor,
      interval: scheduled.interval,
      repetitions: scheduled.repetitions,
      nextReviewAt: scheduled.nextReviewAt,
      lastSeenAt: new Date(),
    },
  });

  return NextResponse.json({ ok: true, isCorrect });
}
