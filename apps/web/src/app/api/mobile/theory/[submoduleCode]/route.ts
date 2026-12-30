import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import type { TheoryPayload } from "@civic/core";
import { getPublishedTheory } from "@/lib/content";
import { pickLabel } from "@/lib/labels";
import {
  jsonError,
  questionLanguageSettings,
  requireMobileContext,
} from "@/lib/mobile-api";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ submoduleCode: string }> },
) {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const { submoduleCode } = await params;
  const submodule = await prisma.submodule.findUnique({
    where: { code: submoduleCode },
    include: {
      module: true,
      theory: { select: { status: true } },
    },
  });
  if (!submodule) return jsonError("not_found", 404);

  const accessible = ctx.access.accessible[submodule.module.code] ?? false;
  if (!accessible) return jsonError("premium_required", 403);

  const theory = await getPublishedTheory(submoduleCode);
  if (!theory || submodule.theory?.status !== "PUBLISHED") {
    return jsonError("not_found", 404);
  }

  const payload: TheoryPayload = {
    moduleCode: submodule.module.code,
    submoduleCode: submodule.code,
    submoduleLabel: pickLabel(ctx.lang, submodule),
    title: theory.title,
    body: theory.body,
    readingMinutes: theory.readingMinutes,
    languageSettings: questionLanguageSettings(ctx.settings),
  };

  return NextResponse.json(payload);
}
