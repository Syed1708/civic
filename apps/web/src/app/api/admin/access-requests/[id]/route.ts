import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  reviewAccessRequest,
  validateAccessRequestReview,
} from "@/lib/access-requests";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || role !== "ADMIN") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;
  let payload: { action?: unknown; durationDays?: unknown; note?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validateAccessRequestReview(payload);
  if (problem) return NextResponse.json({ error: problem }, { status: 422 });

  try {
    const updated = await reviewAccessRequest(session.user.id, id, {
      action: payload.action === "approve" ? "approve" : "deny",
      durationDays: typeof payload.durationDays === "number" ? payload.durationDays : null,
      note: typeof payload.note === "string" ? payload.note : null,
    });
    return NextResponse.json({ id: updated.id, status: updated.status });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
