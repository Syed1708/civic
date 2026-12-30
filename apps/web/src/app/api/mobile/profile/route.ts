import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import type { ProfilePayload } from "@civic/core";
import { getPremiumStatus } from "@/lib/access";
import { isEmailConfigured } from "@/lib/email";
import {
  iso,
  jsonError,
  requireMobileContext,
  serializePremium,
  toMobileUser,
} from "@/lib/mobile-api";

export async function GET() {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const [user, accounts, premium] = await Promise.all([
    prisma.user.findUnique({
      where: { id: ctx.userId },
      select: {
        id: true,
        name: true,
        email: true,
        image: true,
        role: true,
        emailVerified: true,
        createdAt: true,
        lastLoginAt: true,
        loginCount: true,
      },
    }),
    prisma.account.findMany({
      where: { userId: ctx.userId },
      select: { providerId: true, createdAt: true },
      orderBy: { createdAt: "asc" },
    }),
    getPremiumStatus(ctx.userId),
  ]);

  if (!user) return jsonError("not_found", 404);

  const payload: ProfilePayload = {
    user: toMobileUser(user),
    memberSince: user.createdAt.toISOString(),
    lastLoginAt: iso(user.lastLoginAt),
    loginCount: user.loginCount,
    accounts: accounts.map((account) => ({
      providerId: account.providerId,
      createdAt: account.createdAt.toISOString(),
    })),
    premium: serializePremium(premium),
    emailVerificationEnabled: isEmailConfigured(),
  };

  return NextResponse.json(payload);
}
