import { NextResponse } from "next/server";
import type { BillingSyncPayload } from "@civic/core";
import { getPremiumStatus } from "@/lib/access";
import { syncCheckoutSession } from "@/lib/billing";
import { jsonError, requireMobileContext, serializePremium } from "@/lib/mobile-api";
import { isStripeConfigured } from "@/lib/stripe";

export async function POST(request: Request) {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);
  if (!isStripeConfigured()) return jsonError("stripe_unavailable", 503);

  let body: { sessionId?: unknown };
  try {
    body = await request.json();
  } catch {
    return jsonError("invalid body", 400);
  }

  if (typeof body.sessionId !== "string" || !body.sessionId.trim()) {
    return jsonError("invalid body", 400);
  }

  try {
    const synced = await syncCheckoutSession(body.sessionId.trim(), ctx.userId);
    const premium = await getPremiumStatus(ctx.userId);
    const payload: BillingSyncPayload = {
      confirmed: synced.confirmed,
      premium: serializePremium(premium),
    };
    return NextResponse.json(payload);
  } catch (error) {
    console.error("Mobile billing sync error", error);
    const code =
      error instanceof Error && error.message === "stripe_unavailable"
        ? "stripe_unavailable"
        : "error";
    return jsonError(code, code === "stripe_unavailable" ? 503 : 400);
  }
}
