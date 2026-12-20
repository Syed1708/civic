import "server-only";
import { prisma } from "@civic/db";
import { getRequestT } from "@/lib/server-i18n";

export async function revokeUserSessions(actorId: string, userId: string) {
  const t = await getRequestT();
  if (actorId === userId) {
    throw new Error(t("error.cantRevokeOwnSessions"));
  }

  const target = await prisma.user.findUnique({ where: { id: userId }, select: { id: true } });
  if (!target) throw new Error(t("error.userNotFound"));

  const result = await prisma.session.deleteMany({ where: { userId } });
  return { revoked: result.count };
}

export async function revokeEntitlement(entitlementId: string) {
  const t = await getRequestT();
  const row = await prisma.entitlement.findUnique({
    where: { id: entitlementId },
    select: { id: true, status: true, currentPeriodEnd: true, plan: true },
  });
  if (!row || row.plan === "FREE") {
    throw new Error(t("error.entitlementNotFound"));
  }

  const now = new Date();
  const isActive =
    row.status === "active" && (row.currentPeriodEnd === null || row.currentPeriodEnd > now);
  if (!isActive) {
    throw new Error(t("error.entitlementAlreadyRevoked"));
  }

  return prisma.entitlement.update({
    where: { id: entitlementId },
    data: { status: "revoked", currentPeriodEnd: now },
    select: { id: true, status: true },
  });
}
