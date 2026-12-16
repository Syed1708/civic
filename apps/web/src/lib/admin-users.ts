import "server-only";
import { prisma } from "@civic/db";
import { getRequestT } from "@/lib/server-i18n";

export const USER_ROLES = ["LEARNER", "EDITOR", "ADMIN"] as const;
export type UserRole = (typeof USER_ROLES)[number];

export function isUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && USER_ROLES.includes(value as UserRole);
}

export async function updateUserRole(actorId: string, userId: string, role: UserRole) {
  const t = await getRequestT();

  if (actorId === userId) {
    throw new Error(t("admin.cantEditOwnRole"));
  }

  const target = await prisma.user.findUnique({
    where: { id: userId },
    select: { id: true, role: true },
  });
  if (!target) throw new Error(t("error.userNotFound"));
  if (target.role === role) return target;

  if (target.role === "ADMIN" && role !== "ADMIN") {
    const admins = await prisma.user.count({ where: { role: "ADMIN" } });
    if (admins <= 1) {
      throw new Error(t("error.lastAdmin"));
    }
  }

  return prisma.user.update({
    where: { id: userId },
    data: { role },
    select: { id: true, role: true },
  });
}
