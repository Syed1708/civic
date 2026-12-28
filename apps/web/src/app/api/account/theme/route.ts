import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: { darkMode?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (typeof body.darkMode !== "boolean") {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  await prisma.userSettings.upsert({
    where: { userId: session.user.id },
    update: { darkMode: body.darkMode },
    create: { userId: session.user.id, darkMode: body.darkMode },
  });

  return NextResponse.json({ ok: true, darkMode: body.darkMode });
}
