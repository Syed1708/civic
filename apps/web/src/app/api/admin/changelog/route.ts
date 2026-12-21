import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import { createChangelog, type ChangelogPayload } from "@/lib/admin-changelog";

export async function POST(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: ChangelogPayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  try {
    const row = await createChangelog(payload);
    return NextResponse.json({ id: row.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 422 },
    );
  }
}
