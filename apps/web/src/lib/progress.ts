import "server-only";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import { pickLabel } from "@/lib/labels";
import { percent } from "@/lib/utils";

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

export interface SubmoduleProgressStat {
  total: number;
  seen: number;
  mastered: number;
  percent: number;
  completed: boolean;
  accuracy: number;
}

export interface ModuleProgressStat {
  total: number;
  seen: number;
  mastered: number;
  percent: number;
  completedSubmodules: number;
  totalSubmodules: number;
  completed: boolean;
}

export interface UserLearningProgress {
  byModule: Record<string, ModuleProgressStat>;
  bySubmodule: Record<string, SubmoduleProgressStat>;
}

export async function getProgressOverview(
  userId: string,
  lang: Lang,
  allowedModuleCodes?: readonly string[] | null,
) {
  const allowed = allowedModuleCodes ? new Set(allowedModuleCodes) : null;
  const allowedList = allowed ? [...allowed] : null;

  const [progress, modules, attempts, dueCount] = await Promise.all([
    prisma.progress.findMany({ where: { userId } }),
    prisma.module.findMany({
      orderBy: { order: "asc" },
      ...(allowedList ? { where: { code: { in: allowedList } } } : {}),
    }),
    prisma.attempt.findMany({
      where: { userId, finishedAt: { not: null } },
      orderBy: { startedAt: "desc" },
      take: 10,
      include: { examType: true },
    }),
    prisma.progress.count({
      where: {
        userId,
        nextReviewAt: { lte: new Date() },
        ...(allowedList
          ? {
              question: {
                status: "PUBLISHED",
                submodules: {
                  some: { submodule: { module: { code: { in: allowedList } } } },
                },
              },
            }
          : {}),
      },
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
    if (allowed && !allowed.has(code)) continue;
    totalsByModule[code] = (totalsByModule[code] ?? 0) + 1;
  }

  const moduleCodeById = new Map(modules.map((m) => [m.id, m.code]));
  const scopedProgress = allowed
    ? progress.filter((row) => {
        const code = row.moduleId ? moduleCodeById.get(row.moduleId) : undefined;
        return Boolean(code && allowed.has(code));
      })
    : progress;
  const byModule: Record<string, { answered: number; correct: number }> = {};
  for (const row of scopedProgress) {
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

  const totalAnswered = scopedProgress.reduce((sum, row) => sum + row.seenCount, 0);
  const totalCorrect = scopedProgress.reduce((sum, row) => sum + row.correctCount, 0);
  const distinctSeen = scopedProgress.length;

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

/**
 * Completion progress per submodule and module, based on published questions
 * answered correctly at least once (Progress.correctCount > 0). Seen counts
 * are kept separately to distinguish "in progress" from "not started".
 */
export async function getUserLearningProgress(
  userId: string,
  allowedModuleCodes?: readonly string[] | null,
): Promise<UserLearningProgress> {
  const allowed = allowedModuleCodes ? new Set(allowedModuleCodes) : null;
  const allowedList = allowed ? [...allowed] : null;
  const [modules, questions, progressRows] = await Promise.all([
    prisma.module.findMany({
      where: allowedList ? { code: { in: allowedList } } : undefined,
      select: {
        code: true,
        submodules: { select: { id: true, code: true } },
      },
    }),
    prisma.question.findMany({
      where: { status: "PUBLISHED" },
      select: { id: true, submodules: { select: { submoduleId: true } } },
    }),
    prisma.progress.findMany({
      where: { userId, seenCount: { gt: 0 } },
      select: { questionId: true, seenCount: true, correctCount: true },
    }),
  ]);

  const progressByQuestion = new Map(progressRows.map((row) => [row.questionId, row]));
  const totals = new Map<
    string,
    { total: number; seen: number; mastered: number; attempts: number; correct: number }
  >();

  for (const mod of modules) {
    for (const sub of mod.submodules) {
      totals.set(sub.id, { total: 0, seen: 0, mastered: 0, attempts: 0, correct: 0 });
    }
  }

  for (const question of questions) {
    const progress = progressByQuestion.get(question.id);
    for (const link of question.submodules) {
      const acc = totals.get(link.submoduleId);
      if (!acc) continue;
      acc.total += 1;
      if (progress) {
        acc.seen += 1;
        if (progress.correctCount > 0) acc.mastered += 1;
        acc.attempts += progress.seenCount;
        acc.correct += progress.correctCount;
      }
    }
  }

  const bySubmodule: Record<string, SubmoduleProgressStat> = {};
  const byModule: Record<string, ModuleProgressStat> = {};

  for (const mod of modules) {
    let total = 0;
    let seen = 0;
    let mastered = 0;
    let completedSubmodules = 0;

    for (const sub of mod.submodules) {
      const acc = totals.get(sub.id) ?? {
        total: 0,
        seen: 0,
        mastered: 0,
        attempts: 0,
        correct: 0,
      };
      const stat: SubmoduleProgressStat = {
        total: acc.total,
        seen: acc.seen,
        mastered: acc.mastered,
        percent: percent(acc.mastered, acc.total),
        completed: acc.total > 0 && acc.mastered >= acc.total,
        accuracy: percent(acc.correct, acc.attempts),
      };
      bySubmodule[sub.code] = stat;
      total += acc.total;
      seen += acc.seen;
      mastered += acc.mastered;
      if (stat.completed) completedSubmodules += 1;
    }

    byModule[mod.code] = {
      total,
      seen,
      mastered,
      percent: percent(mastered, total),
      completedSubmodules,
      totalSubmodules: mod.submodules.length,
      completed: total > 0 && mastered >= total,
    };
  }

  return { byModule, bySubmodule };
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
