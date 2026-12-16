import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import {
  deleteTheory,
  upsertTheory,
  validateTheory,
  type TheoryPayload,
} from "@/lib/admin-content";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ submoduleId: string }> },
) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { submoduleId } = await params;

  let body: TheoryPayload;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const payload: TheoryPayload = { ...body, submoduleId };
  const problem = await validateTheory(payload, "edit");
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 422 });
  }

  try {
    const theory = await upsertTheory(payload);
    return NextResponse.json({ id: theory.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ submoduleId: string }> },
) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { submoduleId } = await params;

  try {
    await deleteTheory(submoduleId);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
