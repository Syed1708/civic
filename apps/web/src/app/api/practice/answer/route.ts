import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { getModuleAccessMap } from "@/lib/access";
import { gradeAnswer, qualityFromAnswer, scheduleReview } from "@civic/core";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { questionId?: string; optionIds?: string[]; elapsedMs?: number };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const { questionId, optionIds } = body;
  if (!questionId) {
    return NextResponse.json({ error: "questionId required" }, { status: 400 });
  }

  const question = await prisma.question.findUnique({
    where: { id: questionId },
    include: {
      options: true,
      submodules: {
        include: { submodule: { select: { moduleId: true, module: { select: { code: true } } } } },
      },
    },
  });

  if (!question || question.status !== "PUBLISHED") {
    return NextResponse.json({ error: "question not found" }, { status: 404 });
  }

  const role = (session.user as { role?: string }).role;
  const access = await getModuleAccessMap(session.user.id, role);
  const allowed = question.submodules.some(
    (link) => access.accessible[link.submodule.module.code] === true,
  );
  if (!allowed) {
    return NextResponse.json({ error: "premium_required" }, { status: 403 });
  }

  const isCorrect = gradeAnswer(question, optionIds ?? []);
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
