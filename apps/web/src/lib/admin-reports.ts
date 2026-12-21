import "server-only";
import { prisma } from "@civic/db";
import { getRequestT } from "@/lib/server-i18n";

export async function updateReportStatus(
  reportId: string,
  actorId: string,
  action: "resolve" | "dismiss",
) {
  const t = await getRequestT();
  const existing = await prisma.report.findUnique({
    where: { id: reportId },
    select: { id: true, status: true },
  });
  if (!existing) throw new Error(t("error.reportNotFound"));
  if (existing.status !== "OPEN") throw new Error(t("error.reportAlreadyHandled"));

  const status = action === "resolve" ? "RESOLVED" : "DISMISSED";
  return prisma.report.update({
    where: { id: reportId },
    data: { status, resolvedAt: new Date(), resolvedBy: actorId },
    select: { id: true, status: true },
  });
}
