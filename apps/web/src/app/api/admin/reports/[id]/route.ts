import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import { updateReportStatus } from "@/lib/admin-reports";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { action?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const action =
    body.action === "resolve" || body.action === "dismiss" ? body.action : null;
  if (!action) {
    return NextResponse.json({ error: "invalid action" }, { status: 400 });
  }

  const { id } = await params;
  try {
    const report = await updateReportStatus(id, session.user.id, action);
    return NextResponse.json(report);
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
