import "server-only";
import { prisma } from "@civic/db";
import { getRequestT } from "@/lib/server-i18n";
import { isLeadStatus } from "@/lib/b2b-shared";

export async function updateLeadStatus(leadId: string, status: unknown) {
  const t = await getRequestT();
  if (!isLeadStatus(status)) throw new Error(t("error.leadInvalidStatus"));

  const existing = await prisma.b2BLead.findUnique({
    where: { id: leadId },
    select: { id: true },
  });
  if (!existing) throw new Error(t("error.leadNotFound"));

  return prisma.b2BLead.update({
    where: { id: leadId },
    data: { status },
    select: { id: true, status: true },
  });
}
