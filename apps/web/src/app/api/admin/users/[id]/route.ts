import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getRequestT } from "@/lib/server-i18n";
import {
  isUserRole,
  isUserStatus,
  updateUserRole,
  updateUserStatus,
} from "@/lib/admin-users";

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

  let body: { role?: unknown; status?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const { role: nextRole, status: nextStatus } = body ?? {};
  if (nextRole === undefined && nextStatus === undefined) {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (nextRole !== undefined && !isUserRole(nextRole)) {
    const t = await getRequestT();
    return NextResponse.json({ error: t("error.invalidRole") }, { status: 422 });
  }
  if (nextStatus !== undefined && !isUserStatus(nextStatus)) {
    const t = await getRequestT();
    return NextResponse.json({ error: t("error.invalidStatus") }, { status: 422 });
  }

  try {
    const roleUpdate =
      nextRole !== undefined ? await updateUserRole(session.user.id, id, nextRole) : null;
    const statusUpdate =
      nextStatus !== undefined
        ? await updateUserStatus(session.user.id, id, nextStatus)
        : null;
    const user = statusUpdate ?? roleUpdate;
    if (!user) {
      return NextResponse.json({ error: "invalid body" }, { status: 400 });
    }
    return NextResponse.json({ id: user.id, role: user.role, status: user.status });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
