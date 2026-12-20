import "server-only";
import { prisma } from "@civic/db";
import { getRequestT } from "@/lib/server-i18n";

export const USER_ROLES = ["LEARNER", "EDITOR", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const USER_STATUSES = ["ACTIVE", "INACTIVE", "SUSPENDED"] as const;
export type UserStatus = (typeof USER_STATUSES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && USER_ROLES.includes(value as UserRole);
}

export function isUserStatus(value: unknown): value is UserStatus {
  return typeof value === "string" && USER_STATUSES.includes(value as UserStatus);
}

export async function updateUserRole(actorId: string, userId: string, role: UserRole) {
  const t = await getRequestT();

  if (actorId === userId) {
    throw new Error(t("admin.cantEditOwnRole"));
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });
  if (!target) throw new Error(t("error.userNotFound"));
  if (target.role === role) return target;

  if (target.role === "ADMIN" && role !== "ADMIN" && target.status === "ACTIVE") {
    const activeAdmins = await prisma.user.count({
      where: { role: "ADMIN", status: "ACTIVE", id: { not: userId } },
    });
    if (activeAdmins === 0) {
      throw new Error(t("error.lastActiveAdmin"));
    }
  }

  return prisma.$transaction(async (tx) => {
    const updated = await tx.user.update({
      where: { id: userId },
      data: { role },
      select: { id: true, role: true, status: true },
    });
    if (role === "LEARNER") {
      await tx.session.deleteMany({ where: { userId } });
    }
    return updated;
  });
}

export async function updateUserStatus(actorId: string, userId: string, status: UserStatus) {
  const t = await getRequestT();

  if (actorId === userId) {
    throw new Error(t("admin.cantEditOwnStatus"));
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true, status: true },
  });
  if (!target) throw new Error(t("error.userNotFound"));
  if (target.status === status) return target;

  if (target.role === "ADMIN" && target.status === "ACTIVE" && status !== "ACTIVE") {
    const activeAdmins = await prisma.user.count({
      where: { role: "ADMIN", status: "ACTIVE", id: { not: userId } },
    });
    if (activeAdmins === 0) {
      throw new Error(t("error.lastActiveAdmin"));
    }
  }

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.update({
      where: { id: userId },
      data: { status },
      select: { id: true, role: true, status: true },
    });
    if (status !== "ACTIVE") {
      await tx.session.deleteMany({ where: { userId } });
    }
    return user;
  });
}
