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
import { getRequestT, type ServerT } from "@/lib/server-i18n";

export interface MockTestPayload {
  questionCount?: number;
  durationMin?: number;
  passPercent?: number;
  isActive?: boolean;
}

export async function validateMockTest(payload: MockTestPayload): Promise<string | null> {
  const t = await getRequestT();
  if (
    typeof payload.questionCount !== "number" ||
    !Number.isInteger(payload.questionCount) ||
    payload.questionCount < 1 ||
    payload.questionCount > 200
  ) {
    return t("admin.mockTestCountError");
  }
  if (
    typeof payload.durationMin !== "number" ||
    !Number.isInteger(payload.durationMin) ||
    payload.durationMin < 1 ||
    payload.durationMin > 300
  ) {
    return t("admin.mockTestDurationError");
  }
  if (
    typeof payload.passPercent !== "number" ||
    !Number.isInteger(payload.passPercent) ||
    payload.passPercent < 1 ||
    payload.passPercent > 100
  ) {
    return t("admin.mockTestPassError");
  }
  if (typeof payload.isActive !== "boolean") {
    return t("error.activeStatusRequired");
  }
  return null;
}

export async function upsertExamConfig(examTypeId: string, payload: MockTestPayload) {
  const t = await getRequestT();
  const examType = await prisma.examType.findUnique({ where: { id: examTypeId } });
  if (!examType) throw new Error(t("error.examTypeNotFound"));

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

export async function validateGenerateMockTests(
  payload: GenerateMockTestsPayload,
): Promise<string | null> {
  const t = await getRequestT();
  if (typeof payload.examTypeId !== "string" || !payload.examTypeId) {
    return t("error.examTypeRequired");
  }
  if (
    typeof payload.count !== "number" ||
    !Number.isInteger(payload.count) ||
    payload.count < 1 ||
    payload.count > MAX_GENERATE_COUNT
  ) {
    return t("admin.generateCountError", { max: MAX_GENERATE_COUNT });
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
  t: ServerT,
): string[] {
  if (pool.questions.length < questionCount) {
    throw new Error(
      t("error.notEnoughQuestions", {
        available: pool.questions.length,
        requested: questionCount,
      }),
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
        t("error.cannotGenerateQuestions", {
          requested: questionCount,
          available: exam.length,
        }),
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
  const t = await getRequestT();
  if (!Number.isInteger(count) || count < 1 || count > MAX_GENERATE_COUNT) {
    throw new Error(t("admin.generateCountError", { max: MAX_GENERATE_COUNT }));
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
    throw new Error(t("error.configFirst"));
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
        const questionIds = generateQuestionSet(pool, config.questionCount, taken, t);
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
  const t = await getRequestT();
  const mockTest = await prisma.mockTest.findUnique({
    where: { id },
    include: { examConfig: true },
  });
  if (!mockTest) throw new Error(t("error.mockTestNotFound"));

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
  const questionIds = generateQuestionSet(pool, mockTest.examConfig.questionCount, taken, t);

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
  const t = await getRequestT();
  const existing = await prisma.mockTest.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) throw new Error(t("error.mockTestNotFound"));

  return prisma.mockTest.update({ where: { id }, data: { isActive } });
}

export async function deleteMockTest(id: string) {
  const t = await getRequestT();
  const mockTest = await prisma.mockTest.findUnique({
    where: { id },
    select: { id: true, examConfigId: true },
  });
  if (!mockTest) throw new Error(t("error.mockTestNotFound"));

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
  const t = await getRequestT();
  const mockTest = await prisma.mockTest.findUnique({
    where: { id },
    select: { id: true, examConfigId: true },
  });
  if (!mockTest) throw new Error(t("error.mockTestNotFound"));

  const siblings = await prisma.mockTest.findMany({
    where: { examConfigId: mockTest.examConfigId },
    orderBy: [{ order: "asc" }, { id: "asc" }],
    select: { id: true },
  });
  const index = siblings.findIndex((item) => item.id === id);
  if (index === -1) throw new Error(t("error.mockTestNotFound"));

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
