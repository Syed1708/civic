import "server-only";
import { prisma } from "@civic/db";
import type { MockTestQuotaRow } from "@/lib/admin-mock-tests-shared";

export async function getExamTypesWithConfigs() {
  return prisma.examType.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: {
      config: {
        include: {
          _count: { select: { mockTests: true } },
          mockTests: { select: { isActive: true } },
        },
      },
    },
  });
}

export async function getExamTypeWithConfig(examTypeId: string) {
  return prisma.examType.findUnique({
    where: { id: examTypeId },
    include: { config: true },
  });
}

export async function getExamTypeWithMockTests(examTypeId: string) {
  return prisma.examType.findUnique({
    where: { id: examTypeId },
    include: {
      config: {
        include: {
          mockTests: {
            orderBy: [{ order: "asc" }, { id: "asc" }],
            include: { _count: { select: { questions: true } } },
          },
        },
      },
    },
  });
}

export async function getActiveMockTest(mockTestId: string) {
  const mockTest = await prisma.mockTest.findUnique({
    where: { id: mockTestId },
    include: { examConfig: { include: { examType: true } } },
  });

  if (!mockTest || !mockTest.isActive || !mockTest.examConfig.isActive) return null;
  return mockTest;
}

export async function getActiveMockTestsGrouped() {
  const examTypes = await prisma.examType.findMany({
    orderBy: [{ order: "asc" }, { id: "asc" }],
    include: {
      config: {
        include: {
          mockTests: {
            where: { isActive: true },
            orderBy: [{ order: "asc" }, { id: "asc" }],
          },
        },
      },
    },
  });

  return examTypes.flatMap((examType) => {
    const config = examType.config;
    if (!config || !config.isActive || config.mockTests.length === 0) return [];
    return [{ examType, config, mockTests: config.mockTests }];
  });
}

export async function getLatestMockTestAttempts(userId: string) {
  const attempts = await prisma.attempt.findMany({
    where: { userId, mockTestId: { not: null }, finishedAt: { not: null } },
    orderBy: { startedAt: "desc" },
    select: { id: true, mockTestId: true, score: true, total: true, passed: true },
  });

  const latest = new Map<
    string,
    { attemptId: string; score: number | null; total: number; passed: boolean | null }
  >();
  for (const attempt of attempts) {
    if (!attempt.mockTestId || latest.has(attempt.mockTestId)) continue;
    latest.set(attempt.mockTestId, {
      attemptId: attempt.id,
      score: attempt.score,
      total: attempt.total,
      passed: attempt.passed,
    });
  }
  return latest;
}

export async function getActiveExamConfig(code: string) {
  if (code !== "CSP" && code !== "CR" && code !== "NAT") return null;

  const examType = await prisma.examType.findUnique({
    where: { code },
    include: { config: true },
  });

  if (!examType?.config || !examType.config.isActive) return null;
  return { ...examType, config: examType.config };
}

export async function getExamQuotaRows(): Promise<MockTestQuotaRow[]> {
  const [submodules, publishedLinks] = await Promise.all([
    prisma.submodule.findMany({
      where: { examQuota: { gt: 0 } },
      include: { module: true },
      orderBy: [{ module: { order: "asc" } }, { order: "asc" }, { id: "asc" }],
    }),
    prisma.questionSubmodule.findMany({
      where: { question: { status: "PUBLISHED" } },
      select: { submoduleId: true },
    }),
  ]);

  const availableBySubmodule = new Map<string, number>();
  for (const link of publishedLinks) {
    availableBySubmodule.set(
      link.submoduleId,
      (availableBySubmodule.get(link.submoduleId) ?? 0) + 1,
    );
  }

  return submodules.map((submodule) => ({
    moduleCode: submodule.module.code,
    submoduleCode: submodule.code,
    labelFr: submodule.labelFr,
    quota: submodule.examQuota,
    available: availableBySubmodule.get(submodule.id) ?? 0,
  }));
}
