import "server-only";
import { prisma } from "@civic/db";
import type { ExamQuestion } from "@civic/core";
import { toExamQuestion } from "@/lib/content";

export async function getDueReviewQuestions(
  userId: string,
  allowedCodes: readonly string[],
): Promise<ExamQuestion[]> {
  if (allowedCodes.length === 0) return [];

  const due = await prisma.progress.findMany({
    where: {
      userId,
      nextReviewAt: { lte: new Date() },
      question: {
        status: "PUBLISHED",
        submodules: { some: { submodule: { module: { code: { in: [...allowedCodes] } } } } },
      },
    },
    orderBy: { nextReviewAt: "asc" },
    take: 30,
    include: {
      question: {
        include: {
          options: true,
          media: { orderBy: { position: "asc" } },
          submodules: { include: { submodule: { include: { module: true } } } },
        },
      },
    },
  });

  return due
    .filter((row) => row.question.status === "PUBLISHED")
    .map(({ question }) => toExamQuestion(question));
}
