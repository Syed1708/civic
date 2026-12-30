import { NextResponse } from "next/server";
import type { AttemptResultPayload } from "@civic/core";
import { getAttemptResult } from "@/lib/exam-results";
import { jsonError, requireMobileContext } from "@/lib/mobile-api";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ attemptId: string }> },
) {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const { attemptId } = await params;
  const result = await getAttemptResult(attemptId, ctx.userId, ctx.lang);
  if (!result) return jsonError("not_found", 404);

  const payload: AttemptResultPayload = result;
  return NextResponse.json(payload);
}
