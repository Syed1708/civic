import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import { reorderMockTest } from "@/lib/admin-mock-tests";

export async function POST(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let body: { id?: unknown; direction?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (typeof body.id !== "string" || (body.direction !== "up" && body.direction !== "down")) {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  try {
    const moved = await reorderMockTest(body.id, body.direction);
    return NextResponse.json({ ok: true, moved });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
