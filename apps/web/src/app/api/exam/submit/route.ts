import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { scoreExam, PASS_MARK } from "@civic/core";
import type { ExamQuestion } from "@civic/core";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { questionIds?: string[]; answers?: Record<string, string | null> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const questionIds = body.questionIds ?? [];
  const answers = body.answers ?? {};

  if (questionIds.length === 0) {
    return NextResponse.json({ error: "no questions" }, { status: 400 });
  }

  // Load the questions server-side so a tampered client cannot fake results.
  const rows = await prisma.question.findMany({
    where: { id: { in: questionIds } },
    include: {
      options: true,
      submodules: { include: { submodule: { include: { module: true } } } },
    },
  });

  const byId = new Map(rows.map((row) => [row.id, row]));

  const examQuestions: ExamQuestion[] = questionIds
    .map((id) => byId.get(id))
    .filter((row): row is NonNullable<typeof row> => Boolean(row))
    .map((row) => {
      const sub = row.submodules[0]?.submodule;
      return {
        id: row.id,
        kind: row.kind,
        moduleCode: sub?.module.code ?? "",
        submoduleCode: sub?.code ?? "",
        text: { fr: row.textFr, bn: row.textBn, en: row.textEn, ar: row.textAr, ps: row.textPs },
        explanation: {
          fr: row.explanationFr ?? "",
          bn: row.explanationBn,
          en: row.explanationEn,
          ar: row.explanationAr,
          ps: row.explanationPs,
        },
        options: row.options
          .sort((a, b) => a.ord - b.ord)
          .map((option) => ({
            id: option.id,
            ord: option.ord,
            isCorrect: option.isCorrect,
            text: {
              fr: option.textFr,
              bn: option.textBn,
              en: option.textEn,
              ar: option.textAr,
              ps: option.textPs,
            },
          })),
      };
    });

  const result = scoreExam(examQuestions, answers);

  const examType =
    (await prisma.examType.findUnique({ where: { code: "NAT" } })) ??
    (await prisma.examType.findFirst());

  if (!examType) {
    return NextResponse.json({ error: "no exam type configured" }, { status: 500 });
  }

  const attempt = await prisma.attempt.create({
    data: {
      userId: session.user.id,
      examTypeId: examType.id,
      mode: "EXAM",
      finishedAt: new Date(),
      score: result.correct,
      total: examQuestions.length,
      passed: result.correct >= PASS_MARK,
      config: { questionIds },
      questions: {
        create: examQuestions.map((question, position) => ({
          questionId: question.id,
          position,
        })),
      },
      answers: {
        create: result.answers.map((answer, position) => ({
          questionId: answer.questionId,
          optionId: answer.optionId,
          position,
          isCorrect: answer.isCorrect,
        })),
      },
    },
  });

  // Update per-question progress for the SRS queue.
  for (const answer of result.answers) {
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
    total: result.total,
    passed: result.passed,
  });
}
