import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import { deleteChangelog, updateChangelog, type ChangelogPayload } from "@/lib/admin-changelog";

async function requireEditor() {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) return null;
  return session;
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireEditor())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: ChangelogPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const { id } = await params;
  try {
    const row = await updateChangelog(id, payload);
    return NextResponse.json({ id: row.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 422 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  if (!(await requireEditor())) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;
  try {
    await deleteChangelog(id);
    return NextResponse.json({ id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 422 },
    );
  }
}
