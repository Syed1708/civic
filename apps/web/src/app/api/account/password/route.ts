import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { APIError } from "better-auth/api";
import { auth } from "@/lib/auth";
import { getSession } from "@/lib/session";
import { checkRateLimit } from "@/lib/ip-rate-limit";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!(await checkRateLimit(`account-password:${session.user.id}`, 5, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let body: { newPassword?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";
  if (newPassword.length < 8) {
    return NextResponse.json({ error: "too_short" }, { status: 422 });
  }
  if (newPassword.length > 128) {
    return NextResponse.json({ error: "too_long" }, { status: 422 });
  }

  try {
    await auth.api.setPassword({ body: { newPassword }, headers: await headers() });
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof APIError) {
      const code = error.body?.code;
      if (code === "PASSWORD_ALREADY_SET") {
        return NextResponse.json({ error: "password_already_set" }, { status: 409 });
      }
      if (code === "PASSWORD_TOO_SHORT") {
        return NextResponse.json({ error: "too_short" }, { status: 422 });
      }
      if (code === "PASSWORD_TOO_LONG") {
        return NextResponse.json({ error: "too_long" }, { status: 422 });
      }
    }
    console.error("Set password error", error);
    return NextResponse.json({ error: "failed" }, { status: 400 });
  }
}
