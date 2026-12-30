import { NextResponse } from "next/server";
import type { ProgressPayload } from "@civic/core";
import { getPremiumStatus } from "@/lib/access";
import { getLearnerDashboardData } from "@/lib/dashboard";
import { jsonError, requireMobileContext, serializePremium } from "@/lib/mobile-api";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const [data, premium] = await Promise.all([
    getLearnerDashboardData(ctx.userId, ctx.lang, ctx.role),
    getPremiumStatus(ctx.userId),
  ]);
  const payload: ProgressPayload = { ...data, premium: serializePremium(premium) };
  return NextResponse.json(payload);
}
