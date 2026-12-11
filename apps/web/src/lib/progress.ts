import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import { pickLabel } from "@/lib/labels";

export interface ModuleStat {
  code: string;
  label: string;
  color: string | null;
  icon: string | null;
  answered: number;
  correct: number;
  totalQuestions: number;
  accuracy: number;
}

export async function getProgressOverview(userId: string, lang: Lang) {
  const [progress, modules, attempts, dueCount] = await Promise.all([
    prisma.progress.findMany({ where: { userId } }),
    prisma.module.findMany({ orderBy: { order: "asc" } }),
    prisma.attempt.findMany({
      where: { userId, finishedAt: { not: null } },
      orderBy: { startedAt: "desc" },
      take: 10,
      include: { examType: true },
    }),
    prisma.progress.count({
      where: { userId, nextReviewAt: { lte: new Date() } },
    }),
  ]);

  const subtotals = await prisma.question.findMany({
    where: { status: "PUBLISHED" },
    select: { submodules: { select: { submodule: { select: { module: { select: { code: true } } } } } } },
  });

  const totalsByModule: Record<string, number> = {};
  for (const q of subtotals) {
    const code = q.submodules[0]?.submodule.module.code;
    if (!code) continue;
    totalsByModule[code] = (totalsByModule[code] ?? 0) + 1;
  }

  const moduleCodeById = new Map(modules.map((m) => [m.id, m.code]));
  const byModule: Record<string, { answered: number; correct: number }> = {};
  for (const row of progress) {
    const code = row.moduleId ? moduleCodeById.get(row.moduleId) : undefined;
    if (!code) continue;
    byModule[code] ??= { answered: 0, correct: 0 };
    byModule[code].answered += row.seenCount;
    byModule[code].correct += row.correctCount;
  }

  const moduleStats: ModuleStat[] = modules.map((mod) => {
    const stat = byModule[mod.code] ?? { answered: 0, correct: 0 };
    return {
      code: mod.code,
      label: pickLabel(lang, mod),
      color: mod.color,
      icon: mod.icon,
      answered: stat.answered,
      correct: stat.correct,
      totalQuestions: totalsByModule[mod.code] ?? 0,
      accuracy: stat.answered === 0 ? 0 : Math.round((stat.correct / stat.answered) * 100),
    };
  });

  const totalAnswered = progress.reduce((sum, row) => sum + row.seenCount, 0);
  const totalCorrect = progress.reduce((sum, row) => sum + row.correctCount, 0);
  const distinctSeen = progress.length;

  return {
    totalAnswered,
    totalCorrect,
    distinctSeen,
    overallAccuracy: totalAnswered === 0 ? 0 : Math.round((totalCorrect / totalAnswered) * 100),
    dueCount,
    moduleStats,
    recentAttempts: attempts.map((attempt) => ({
      id: attempt.id,
      score: attempt.score ?? 0,
      total: attempt.total,
      passed: Boolean(attempt.passed),
      startedAt: attempt.startedAt,
      mode: attempt.mode,
      examType: pickLabel(lang, attempt.examType),
    })),
  };
}

/** Consecutive days with at least one activity. */
export async function getStreak(userId: string): Promise<number> {
  const attempts = await prisma.attempt.findMany({
    where: { userId, startedAt: { gte: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000) } },
    orderBy: { startedAt: "desc" },
    select: { startedAt: true },
  });

  const days = new Set(attempts.map((a) => a.startedAt.toISOString().slice(0, 10)));
  let streak = 0;
  const cursor = new Date();

  // The streak continues if the learner practised today or yesterday.
  if (!days.has(cursor.toISOString().slice(0, 10))) {
    cursor.setDate(cursor.getDate() - 1);
    if (!days.has(cursor.toISOString().slice(0, 10))) return 0;
  }

  while (days.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export async function getDailyCount(userId: string): Promise<number> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);

  return prisma.attemptAnswer.count({
    where: { attempt: { userId, startedAt: { gte: start } } },
  });
}
