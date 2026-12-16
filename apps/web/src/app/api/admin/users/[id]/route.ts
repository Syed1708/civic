import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getRequestT } from "@/lib/server-i18n";
import { isUserRole, updateUserRole } from "@/lib/admin-users";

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

  let body: { role?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (!isUserRole(body.role)) {
    const t = await getRequestT();
    return NextResponse.json({ error: t("error.invalidRole") }, { status: 422 });
  }

  try {
    const user = await updateUserRole(session.user.id, id, body.role);
    return NextResponse.json({ id: user.id, role: user.role });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
