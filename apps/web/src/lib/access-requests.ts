import "server-only";
import { prisma } from "@civic/db";
import { getRequestT } from "@/lib/server-i18n";
import { addDays } from "@/lib/premium-shared";

export const ACCESS_REQUEST_STATUSES = ["PENDING", "APPROVED", "DENIED"] as const;
export type AccessRequestStatusValue = (typeof ACCESS_REQUEST_STATUSES)[number];

export const ACCESS_REQUEST_DURATIONS = [
  { days: 30, key: "admin.accessRequestDuration30" },
  { days: 90, key: "admin.accessRequestDuration90" },
  { days: 365, key: "admin.accessRequestDuration365" },
  { days: null, key: "admin.accessRequestDurationUnlimited" },
] as const;

export function isAccessRequestStatus(value: unknown): value is AccessRequestStatusValue {
  return (
    typeof value === "string" &&
    (ACCESS_REQUEST_STATUSES as readonly string[]).includes(value)
  );
}

export async function validateAccessRequestPayload(payload: {
  message?: unknown;
}): Promise<string | null> {
  const t = await getRequestT();
  if (typeof payload.message !== "string" || !payload.message.trim()) {
    return t("error.accessRequestMessageRequired");
  }
  const length = payload.message.trim().length;
  if (length < 20) return t("error.accessRequestMessageTooShort");
  if (length > 2000) return t("error.accessRequestMessageTooLong");
  return null;
}

export async function createAccessRequest(userId: string, message: string) {
  const t = await getRequestT();
  const pending = await prisma.accessRequest.findFirst({
    where: { userId, status: "PENDING" },
  });
  if (pending) throw new Error(t("api.requestPending"));
  return prisma.accessRequest.create({
    data: { userId, message: message.trim() },
  });
}

export async function validateAccessRequestReview(payload: {
  action?: unknown;
  durationDays?: unknown;
  note?: unknown;
}): Promise<string | null> {
  const t = await getRequestT();
  if (payload.action !== "approve" && payload.action !== "deny") {
    return t("error.invalidAccessAction");
  }
  if (payload.action === "approve") {
    const duration = payload.durationDays;
    if (duration !== null && duration !== undefined) {
      if (typeof duration !== "number" || ![30, 90, 365].includes(duration)) {
        return t("error.invalidAccessDuration");
      }
    }
  }
  if (
    payload.note != null &&
    (typeof payload.note !== "string" || payload.note.length > 1000)
  ) {
    return t("error.accessRequestNoteTooLong");
  }
  return null;
}

export interface ReviewAccessRequestInput {
  action: "approve" | "deny";
  durationDays?: number | null;
  note?: string | null;
}

export async function reviewAccessRequest(
  actorId: string,
  requestId: string,
  input: ReviewAccessRequestInput,
) {
  const t = await getRequestT();
  const request = await prisma.accessRequest.findUnique({ where: { id: requestId } });
  if (!request) throw new Error(t("error.accessRequestNotFound"));
  if (request.status !== "PENDING") throw new Error(t("error.accessRequestAlreadyReviewed"));

  const durationDays =
    input.action === "approve" && typeof input.durationDays === "number"
      ? input.durationDays
      : null;
  const note =
    typeof input.note === "string" && input.note.trim()
      ? input.note.trim().slice(0, 1000)
      : null;
  const now = new Date();

  return prisma.$transaction(async (tx) => {
    const updated = await tx.accessRequest.update({
      where: { id: requestId },
      data: {
        status: input.action === "approve" ? "APPROVED" : "DENIED",
        adminNote: note,
        reviewedBy: actorId,
        reviewedAt: now,
      },
    });
    if (input.action === "approve") {
      await tx.entitlement.create({
        data: {
          userId: request.userId,
          plan: durationDays ? "PREMIUM_QUARTERLY" : "PREMIUM_LIFETIME",
          status: "active",
          provider: "manual",
          providerRef: request.id,
          currentPeriodEnd: durationDays ? addDays(now, durationDays) : null,
          grantedBy: actorId,
          note,
        },
      });
    }
    return updated;
  });
}
