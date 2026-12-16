import { NextResponse } from "next/server";
import { getSession, isAdminRole } from "@/lib/session";
import {
  createSubmodule,
  validateSubmodule,
  type SubmodulePayload,
} from "@/lib/admin-content";

export async function POST(request: Request) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || !isAdminRole(role)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  let payload: SubmodulePayload;
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validateSubmodule(payload, "create");
  if (problem) {
    return NextResponse.json({ error: problem }, { status: 422 });
  }

  try {
    const sub = await createSubmodule(payload);
    return NextResponse.json({ id: sub.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
