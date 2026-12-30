import { NextResponse } from "next/server";
import type { PracticePayload } from "@civic/core";
import { getModuleByCode, getQuestionsForModule, getQuestionsForSubmodule } from "@/lib/content";
import {
  jsonError,
  questionLanguageSettings,
  requireMobileContext,
} from "@/lib/mobile-api";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const { code } = await params;
  const submoduleCode = new URL(request.url).searchParams.get("submodule")?.trim() || null;

  const mod = await getModuleByCode(code, ctx.lang);
  if (!mod) return jsonError("not_found", 404);
  if (!(ctx.access.accessible[mod.code] ?? false)) {
    return jsonError("premium_required", 403);
  }
  if (submoduleCode && !mod.submodules.some((sub) => sub.code === submoduleCode)) {
    return jsonError("not_found", 404);
  }

  const questions = submoduleCode
    ? await getQuestionsForSubmodule(submoduleCode)
    : await getQuestionsForModule(mod.code);
  const submodule = submoduleCode
    ? (mod.submodules.find((sub) => sub.code === submoduleCode) ?? null)
    : null;

  const payload: PracticePayload = {
    module: { code: mod.code, label: mod.label },
    submodule: submodule ? { code: submodule.code, label: submodule.label } : null,
    questions,
    languageSettings: questionLanguageSettings(ctx.settings),
  };

  return NextResponse.json(payload);
}
