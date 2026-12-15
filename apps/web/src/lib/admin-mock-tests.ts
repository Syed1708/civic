import "server-only";
import { prisma } from "@civic/db";
import { buildExam, scaleTemplate, type ExamQuestion } from "@civic/core";
import { getAllPublishedQuestions } from "@/lib/content";
import { getExamQuotaRows } from "@/lib/exam-configs";
import {
  MAX_GENERATE_COUNT,
  quotaRowsToTemplate,
} from "@/lib/admin-mock-tests-shared";
import type { MockTestQuotaRow } from "@/lib/admin-mock-tests-shared";

export interface MockTestPayload {
  questionCount?: number;
  durationMin?: number;
  passPercent?: number;
  isActive?: boolean;
}

export function validateMockTest(payload: MockTestPayload): string | null {
  if (
    typeof payload.questionCount !== "number" ||
    !Number.isInteger(payload.questionCount) ||
    payload.questionCount < 1 ||
    payload.questionCount > 200
  ) {
    return "Le nombre de questions doit être un entier entre 1 et 200.";
  }
  if (
    typeof payload.durationMin !== "number" ||
    !Number.isInteger(payload.durationMin) ||
    payload.durationMin < 1 ||
    payload.durationMin > 300
  ) {
    return "La durée doit être un entier entre 1 et 300 minutes.";
  }
  if (
    typeof payload.passPercent !== "number" ||
    !Number.isInteger(payload.passPercent) ||
    payload.passPercent < 1 ||
    payload.passPercent > 100
  ) {
    return "Le taux de réussite doit être un entier entre 1 et 100.";
  }
  if (typeof payload.isActive !== "boolean") {
    return "Le statut actif est requis.";
  }
  return null;
}

export async function upsertExamConfig(examTypeId: string, payload: MockTestPayload) {
  const examType = await prisma.examType.findUnique({ where: { id: examTypeId } });
  if (!examType) throw new Error("Type d'examen introuvable.");

  const data = {
    questionCount: payload.questionCount!,
    durationSec: payload.durationMin! * 60,
    passRatio: payload.passPercent! / 100,
    isActive: payload.isActive!,
  };

  return prisma.examConfig.upsert({
    where: { examTypeId },
    create: { examTypeId, ...data },
    update: data,
  });
}

export interface GenerateMockTestsPayload {
  examTypeId?: string;
  count?: number;
}

export function validateGenerateMockTests(payload: GenerateMockTestsPayload): string | null {
  if (typeof payload.examTypeId !== "string" || !payload.examTypeId) {
    return "Le type d'examen est requis.";
  }
  if (
    typeof payload.count !== "number" ||
    !Number.isInteger(payload.count) ||
    payload.count < 1 ||
    payload.count > MAX_GENERATE_COUNT
  ) {
    return `Le nombre d'examens à générer doit être un entier entre 1 et ${MAX_GENERATE_COUNT}.`;
  }
  return null;
}

interface QuestionPool {
  questions: ExamQuestion[];
  quotaRows: MockTestQuotaRow[];
}

async function loadQuestionPool(): Promise<QuestionPool> {
  const [questions, quotaRows] = await Promise.all([
    getAllPublishedQuestions(),
    getExamQuotaRows(),
  ]);
  return { questions, quotaRows };
}

function setSignature(ids: string[]): string {
  return [...ids].sort().join("|");
}

function generateQuestionSet(
  pool: QuestionPool,
  questionCount: number,
  taken: Set<string>,
): string[] {
  if (pool.questions.length < questionCount) {
    throw new Error(
      `Pas assez de questions publiées (${pool.questions.length}) pour générer un examen de ${questionCount} questions.`,
    );
  }

  const template = scaleTemplate(quotaRowsToTemplate(pool.quotaRows), questionCount);
  let last: string[] = [];

  for (let attempt = 0; attempt < 25; attempt++) {
    const exam = buildExam(pool.questions, {
      seed: Math.floor(Math.random() * 2 ** 31),
      length: questionCount,
      template,
    });
    if (exam.length < questionCount) {
      throw new Error(
        `Impossible de générer ${questionCount} questions (seulement ${exam.length} disponibles).`,
      );
    }
    const ids = exam.map((question) => question.id);
    last = ids;
    const signature = setSignature(ids);
    if (!taken.has(signature)) {
      taken.add(signature);
      return ids;
    }
  }

  taken.add(setSignature(last));
  return last;
}

export async function generateMockTests(examTypeId: string, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > MAX_GENERATE_COUNT) {
    throw new Error(
      `Le nombre d'examens à générer doit être un entier entre 1 et ${MAX_GENERATE_COUNT}.`,
    );
  }

  const examType = await prisma.examType.findUnique({
    where: { id: examTypeId },
    include: {
      config: {
        include: {
          mockTests: {
            select: {
              order: true,
              questions: { select: { questionId: true } },
            },
          },
        },
      },
    },
  });
  if (!examType?.config) {
    throw new Error("Configurez d'abord l'examen blanc de ce type.");
  }

  const config = examType.config;
  const pool = await loadQuestionPool();
  const taken = new Set(
    config.mockTests.map((mockTest) =>
      setSignature(mockTest.questions.map((question) => question.questionId)),
    ),
  );
  let nextOrder =
    config.mockTests.reduce((max, mockTest) => Math.max(max, mockTest.order), -1) + 1;

  const ids = await prisma.$transaction(
    async (tx) => {
      const createdIds: string[] = [];
      for (let index = 0; index < count; index++) {
        const questionIds = generateQuestionSet(pool, config.questionCount, taken);
        const created = await tx.mockTest.create({
          data: {
            examConfigId: config.id,
            order: nextOrder++,
            isActive: true,
            questions: {
              create: questionIds.map((questionId, position) => ({
                questionId,
                position,
              })),
            },
          },
          select: { id: true },
        });
        createdIds.push(created.id);
      }
      return createdIds;
    },
    { timeout: 20000 },
  );

  return { ids };
}

export async function regenerateMockTest(id: string) {
  const mockTest = await prisma.mockTest.findUnique({
    where: { id },
    include: { examConfig: true },
  });
  if (!mockTest) throw new Error("Examen blanc introuvable.");

  const siblings = await prisma.mockTest.findMany({
    where: { examConfigId: mockTest.examConfigId, id: { not: id } },
    select: { questions: { select: { questionId: true } } },
  });
  const pool = await loadQuestionPool();
  const taken = new Set(
    siblings.map((sibling) =>
      setSignature(sibling.questions.map((question) => question.questionId)),
    ),
  );
  const questionIds = generateQuestionSet(pool, mockTest.examConfig.questionCount, taken);

  await prisma.$transaction(async (tx) => {
    await tx.mockTestQuestion.deleteMany({ where: { mockTestId: id } });
    await tx.mockTestQuestion.createMany({
      data: questionIds.map((questionId, position) => ({
        mockTestId: id,
        questionId,
        position,
      })),
    });
  });

  return mockTest;
}

export async function setMockTestActive(id: string, isActive: boolean) {
  const existing = await prisma.mockTest.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw new Error("Examen blanc introuvable.");

  return prisma.mockTest.update({ where: { id }, data: { isActive } });
}

export async function deleteMockTest(id: string) {
  const mockTest = await prisma.mockTest.findUnique({
    where: { id },
    select: { id: true, examConfigId: true },
  });
  if (!mockTest) throw new Error("Examen blanc introuvable.");

  await prisma.$transaction(async (tx) => {
    await tx.mockTest.delete({ where: { id } });
    const remaining = await tx.mockTest.findMany({
      where: { examConfigId: mockTest.examConfigId },
      orderBy: [{ order: "asc" }, { id: "asc" }],
      select: { id: true },
    });
    for (const [position, item] of remaining.entries()) {
      await tx.mockTest.update({ where: { id: item.id }, data: { order: position } });
    }
  });
}

export async function reorderMockTest(id: string, direction: "up" | "down") {
  const mockTest = await prisma.mockTest.findUnique({
    where: { id },
    select: { id: true, examConfigId: true },
  });
  if (!mockTest) throw new Error("Examen blanc introuvable.");

  const siblings = await prisma.mockTest.findMany({
    where: { examConfigId: mockTest.examConfigId },
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  const index = siblings.findIndex((item) => item.id === id);
  if (index === -1) throw new Error("Examen blanc introuvable.");

  const target = direction === "up" ? index - 1 : index + 1;
  if (target < 0 || target >= siblings.length) return false;

  const reordered = [...siblings];
  [reordered[index], reordered[target]] = [reordered[target], reordered[index]];

  await prisma.$transaction(
    reordered.map((item, position) =>
      prisma.mockTest.update({ where: { id: item.id }, data: { order: position } }),
    ),
  );
  return true;
}
