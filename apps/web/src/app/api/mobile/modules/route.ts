import { NextResponse } from "next/server";
import type { ModulesPayload } from "@civic/core";
import { getModulesWithCounts } from "@/lib/content";
import { allowedModuleCodes, jsonError, requireMobileContext } from "@/lib/mobile-api";
import { getProgressOverview, getUserLearningProgress } from "@/lib/progress";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const allowedCodes = allowedModuleCodes(ctx.access);
  const [modules, overview, learning] = await Promise.all([
    getModulesWithCounts(ctx.lang),
    getProgressOverview(ctx.userId, ctx.lang, allowedCodes),
    getUserLearningProgress(ctx.userId, allowedCodes),
  ]);

  const payload: ModulesPayload = {
    modules: modules.map((mod) => ({
      ...mod,
      accessible: ctx.access.accessible[mod.code] ?? false,
    })),
    learning,
    moduleStats: overview.moduleStats,
    access: ctx.access,
  };

  return NextResponse.json(payload);
}
