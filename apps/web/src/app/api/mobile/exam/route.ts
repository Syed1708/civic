import { NextResponse } from "next/server";
import type { ExamCatalogPayload } from "@civic/core";
import { passMarkFor } from "@/lib/admin-mock-tests-shared";
import { getActiveMockTestsGrouped, getLatestMockTestAttempts } from "@/lib/exam-configs";
import { pickLabel } from "@/lib/labels";
import { jsonError, requireMobileContext } from "@/lib/mobile-api";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  if (!ctx.access.hasPremium) {
    const payload: ExamCatalogPayload = { premium: false, groups: [] };
    return NextResponse.json(payload);
  }

  const [groups, latestAttempts] = await Promise.all([
    getActiveMockTestsGrouped(),
    getLatestMockTestAttempts(ctx.userId),
  ]);

  const payload: ExamCatalogPayload = {
    premium: true,
    groups: groups.map(({ examType, config, mockTests }) => ({
      examType: {
        id: examType.id,
        code: examType.code,
        label: pickLabel(ctx.lang, examType),
        minLevel: examType.minLevel,
      },
      config: {
        questionCount: config.questionCount,
        durationSec: config.durationSec,
        passRatio: config.passRatio,
        passMark: passMarkFor(config.questionCount, config.passRatio),
      },
      mockTests: mockTests.map((mockTest) => {
        const last = latestAttempts.get(mockTest.id);
        return {
          id: mockTest.id,
          number: mockTest.order + 1,
          questionCount: config.questionCount,
          lastAttempt: last
            ? {
                attemptId: last.attemptId,
                score: last.score,
                total: last.total,
                passed: last.passed,
              }
            : null,
        };
      }),
    })),
  };

  return NextResponse.json(payload);
}
