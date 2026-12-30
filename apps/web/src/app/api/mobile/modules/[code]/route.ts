import { NextResponse } from "next/server";
import type { ModuleDetailPayload, ModuleSummaryPayload } from "@civic/core";
import { getModuleByCode } from "@/lib/content";
import { allowedModuleCodes, jsonError, requireMobileContext } from "@/lib/mobile-api";
import { getUserLearningProgress } from "@/lib/progress";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const { code } = await params;
  const mod = await getModuleByCode(code, ctx.lang);
  if (!mod) return jsonError("not_found", 404);

  const accessible = ctx.access.accessible[mod.code] ?? false;
  const learning = await getUserLearningProgress(
    ctx.userId,
    allowedModuleCodes(ctx.access),
  );

  const modulePayload: ModuleSummaryPayload = {
    id: mod.id,
    code: mod.code,
    icon: mod.icon,
    color: mod.color,
    isPremium: mod.isPremium,
    label: mod.label,
    description: mod.description,
    questionCount: mod.submodules.reduce((sum, sub) => sum + sub.questionCount, 0),
    submodules: mod.submodules,
    accessible,
  };

  const payload: ModuleDetailPayload = { module: modulePayload, learning, accessible };
  return NextResponse.json(payload);
}
