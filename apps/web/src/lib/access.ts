import "server-only";
import { prisma } from "@civic/db";
import { isAdminRole } from "@/lib/session";

export interface PremiumStatus {
  active: boolean;
  unlimited: boolean;
  expiresAt: Date | null;
  source: "stripe" | "manual" | null;
  entitlementId: string | null;
}

export interface EntitlementSummaryInput {
  id?: string;
  plan: string;
  status: string;
  provider?: string | null;
  currentPeriodEnd: Date | null;
}

export interface ModuleAccessMap {
  hasPremium: boolean;
  bypass: boolean;
  accessible: Record<string, boolean>;
}

export function summarizeEntitlementRows(
  rows: readonly EntitlementSummaryInput[],
  now = new Date(),
): PremiumStatus {
  let active = false;
  let unlimited = false;
  let expiresAt: Date | null = null;
  let source: PremiumStatus["source"] = null;
  let entitlementId: string | null = null;

  for (const row of rows) {
    if (row.status !== "active" || row.plan === "FREE") continue;
    const isValid = row.currentPeriodEnd === null || row.currentPeriodEnd > now;
    if (!isValid) continue;
    active = true;
    if (row.currentPeriodEnd === null) {
      unlimited = true;
    } else if (!expiresAt || row.currentPeriodEnd > expiresAt) {
      expiresAt = row.currentPeriodEnd;
    }
    if (!entitlementId) {
      entitlementId = row.id ?? null;
      source = row.provider === "manual" ? "manual" : row.provider === "stripe" ? "stripe" : null;
    }
  }

  return {
    active,
    unlimited,
    expiresAt: active && !unlimited ? expiresAt : null,
    source,
    entitlementId,
  };
}

export async function getPremiumStatus(userId: string): Promise<PremiumStatus> {
  const rows = await prisma.entitlement.findMany({
    where: { userId, status: "active", plan: { not: "FREE" } },
    orderBy: { createdAt: "desc" },
    select: { id: true, plan: true, status: true, provider: true, currentPeriodEnd: true },
  });

  return summarizeEntitlementRows(rows);
}

export function activePremiumWhere(now = new Date()) {
  return {
    status: "active",
    plan: { not: "FREE" as const },
    OR: [{ currentPeriodEnd: null }, { currentPeriodEnd: { gt: now } }],
  };
}

export async function getModuleAccessMap(
  userId: string | null | undefined,
  role?: string | null,
): Promise<ModuleAccessMap> {
  const modules = await prisma.module.findMany({
    select: { code: true, isPremium: true },
  });
  const bypass = isAdminRole(role);
  const hasPremium = bypass
    ? true
    : userId
      ? (await getPremiumStatus(userId)).active
      : false;

  const accessible: Record<string, boolean> = {};
  for (const mod of modules) {
    accessible[mod.code] = bypass || !mod.isPremium || hasPremium;
  }

  return { hasPremium, bypass, accessible };
}

export async function hasPremiumAccess(
  userId: string | null | undefined,
  role?: string | null,
): Promise<boolean> {
  if (isAdminRole(role)) return true;
  if (!userId) return false;
  return (await getPremiumStatus(userId)).active;
}
