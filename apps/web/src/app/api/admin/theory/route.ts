import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import { upsertTheory, validateTheory, type TheoryPayload } from "@/lib/admin-content";

export async function POST(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: TheoryPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validateTheory(payload, "create");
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
