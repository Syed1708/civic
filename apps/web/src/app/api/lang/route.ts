import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { LANG_COOKIE } from "@/lib/i18n";
import type { Lang } from "@civic/core";

const LANGS: Lang[] = ["fr", "bn", "en", "ar", "ps"];

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const lang = body.lang;
  if (typeof lang !== "string" || !LANGS.includes(lang as Lang)) {
    return NextResponse.json({ error: "invalid lang" }, { status: 400 });
  }

  const session = await getSession();
  if (session?.user) {
    await prisma.userSettings.upsert({
      where: { userId: session.user.id },
      update: { uiLanguage: lang },
      create: {
        userId: session.user.id,
        uiLanguage: lang,
        questionLanguage: lang === "fr" ? "bn" : lang,
      },
    });
  }

  const response = NextResponse.json({ ok: true, lang });
  response.cookies.set(LANG_COOKIE, lang, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  return response;
}
