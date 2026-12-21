import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { gradeAnswer } from "@civic/core";
import { examPoolWhere } from "@/lib/public-content";
import {
  compactLocalized,
  type PublicQuizScoreResponse,
} from "@/lib/public-quiz-shared";
import { getExamSlugInfo, isSeoLocale } from "@/lib/seo-locales";

const MAX_QUESTIONS = 40;
const MAX_OPTIONS = 10;

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }
  if (!body || typeof body !== "object") {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const { exam, lang, answers } = body as {
    exam?: string;
    lang?: string;
    answers?: unknown;
  };

  const examInfo = getExamSlugInfo(exam);
  if (!examInfo) {
    return NextResponse.json({ error: "invalid_exam" }, { status: 400 });
  }
  if (!answers || typeof answers !== "object" || Array.isArray(answers)) {
    return NextResponse.json({ error: "invalid_answers" }, { status: 400 });
  }

  const langValue = isSeoLocale(lang) ? lang : "fr";
  const entries = Object.entries(answers as Record<string, unknown>).slice(0, MAX_QUESTIONS);
  const questionIds: string[] = [];
  const cleanAnswers: Record<string, string[]> = {};

  for (const [questionId, value] of entries) {
    if (!questionId || questionId.length > 64 || !Array.isArray(value)) continue;
    questionIds.push(questionId);
    cleanAnswers[questionId] = value
      .filter((item): item is string => typeof item === "string")
      .slice(0, MAX_OPTIONS);
  }

  const emptyResponse: PublicQuizScoreResponse = { correct: 0, total: 0, results: {} };
  if (questionIds.length === 0) {
    return NextResponse.json(emptyResponse);
  }

  const rows = await prisma.question.findMany({
    where: {
      id: { in: questionIds },
      ...examPoolWhere(examInfo.code),
    },
    select: {
      id: true,
      options: { select: { id: true, isCorrect: true } },
      explanationFr: true,
      explanationBn: true,
      explanationEn: true,
      explanationAr: true,
      explanationPs: true,
    },
  });
  const byId = new Map(rows.map((row) => [row.id, row]));

  const response: PublicQuizScoreResponse = { correct: 0, total: 0, results: {} };
  for (const questionId of questionIds) {
    const row = byId.get(questionId);
    if (!row) continue;
    const isCorrect = gradeAnswer(row, cleanAnswers[questionId] ?? []);
    response.total++;
    if (isCorrect) response.correct++;
    response.results[questionId] = {
      correct: isCorrect,
      correctOptionIds: row.options.filter((option) => option.isCorrect).map((option) => option.id),
      explanation: compactLocalized(langValue, {
        fr: row.explanationFr ?? "",
        bn: row.explanationBn,
        en: row.explanationEn,
        ar: row.explanationAr,
        ps: row.explanationPs,
      }),
    };
  }

  return NextResponse.json(response);
}
