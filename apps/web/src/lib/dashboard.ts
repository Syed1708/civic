import "server-only";
import type { DashboardPayload, Lang, ProgressOverviewPayload } from "@civic/core";
import { getModuleAccessMap } from "@/lib/access";
import { allowedModuleCodes, serializeSettings } from "@/lib/mobile-api";
import {
  getDailyCount,
  getProgressOverview,
  getStreak,
  getUserLearningProgress,
} from "@/lib/progress";
import { getSettings } from "@/lib/settings";

type RawOverview = Awaited<ReturnType<typeof getProgressOverview>>;

export function serializeOverview(overview: RawOverview): ProgressOverviewPayload {
  return {
    ...overview,
    recentAttempts: overview.recentAttempts.map((attempt) => ({
      ...attempt,
      startedAt: attempt.startedAt.toISOString(),
    })),
  };
}

export async function getLearnerDashboardData(
  userId: string,
  lang: Lang,
  role?: string | null,
): Promise<Omit<DashboardPayload, "premium">> {
  const access = await getModuleAccessMap(userId, role);
  const allowedCodes = allowedModuleCodes(access);

  const [overview, learning, streak, dailyCount, settings] = await Promise.all([
    getProgressOverview(userId, lang, allowedCodes),
    getUserLearningProgress(userId, allowedCodes),
    getStreak(userId),
    getDailyCount(userId),
    getSettings(userId, lang),
  ]);

  return {
    overview: serializeOverview(overview),
    learning,
    streak,
    dailyCount,
    settings: serializeSettings(settings),
    access,
  };
}
