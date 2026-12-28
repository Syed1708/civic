import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { isExamSession } from "@/lib/exam-session";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  let body: { session?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (!isExamSession(body.session)) {
    return NextResponse.json({ error: "invalid session" }, { status: 400 });
  }

  const attempt = await prisma.attempt.findUnique({
    where: { id },
    select: { id: true, userId: true, mode: true, finishedAt: true, config: true },
  });
  if (!attempt || attempt.userId !== session.user.id) {
    return NextResponse.json({ error: "not found" }, { status: 404 });
  }
  if (attempt.mode !== "EXAM" || attempt.finishedAt !== null) {
    return NextResponse.json({ error: "attempt_closed" }, { status: 409 });
  }

  const current =
    attempt.config && typeof attempt.config === "object" && !Array.isArray(attempt.config)
      ? (attempt.config as Record<string, unknown>)
      : {};

  await prisma.attempt.update({
    where: { id: attempt.id },
    data: {
      config: { ...current, session: body.session } as unknown as Prisma.InputJsonValue,
    },
  });

  return NextResponse.json({ ok: true });
}
