import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { checkRateLimit } from "@/lib/ip-rate-limit";
import {
  createAccessRequest,
  validateAccessRequestPayload,
} from "@/lib/access-requests";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await checkRateLimit(`access-request:${session.user.id}`, 5, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let payload: { message?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validateAccessRequestPayload(payload);
  if (problem) return NextResponse.json({ error: problem }, { status: 422 });

  try {
    const created = await createAccessRequest(session.user.id, String(payload.message));
    return NextResponse.json({ id: created.id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
