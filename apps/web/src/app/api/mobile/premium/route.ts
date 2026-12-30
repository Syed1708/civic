import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import type { PremiumPayload } from "@civic/core";
import { getPremiumStatus } from "@/lib/access";
import { jsonError, requireMobileContext, serializePremium } from "@/lib/mobile-api";
import { formatPremiumPrice } from "@/lib/premium-shared";
import { isStripeCheckoutEnabled } from "@/lib/stripe";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const [status, latestRequest] = await Promise.all([
    getPremiumStatus(ctx.userId),
    prisma.accessRequest.findFirst({
      where: { userId: ctx.userId },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const payload: PremiumPayload = {
    status: serializePremium(status),
    stripeReady: isStripeCheckoutEnabled(),
    priceLabel: formatPremiumPrice(ctx.lang),
    latestRequest: latestRequest
      ? {
          id: latestRequest.id,
          status: latestRequest.status,
          message: latestRequest.message,
          adminNote: latestRequest.adminNote,
          createdAt: latestRequest.createdAt.toISOString(),
        }
      : null,
  };

  return NextResponse.json(payload);
}
