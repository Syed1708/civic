import { NextResponse } from "next/server";
import type { ReviewPayload } from "@civic/core";
import {
  allowedModuleCodes,
  jsonError,
  questionLanguageSettings,
  requireMobileContext,
} from "@/lib/mobile-api";
import { getDueReviewQuestions } from "@/lib/review";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const questions = await getDueReviewQuestions(ctx.userId, allowedModuleCodes(ctx.access));
  const payload: ReviewPayload = {
    questions,
    languageSettings: questionLanguageSettings(ctx.settings),
  };
  return NextResponse.json(payload);
}
