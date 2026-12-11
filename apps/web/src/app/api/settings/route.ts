import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import type { Lang } from "@civic/core";

const LANGS: Lang[] = ["fr", "bn", "en", "ar", "ps"];

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const asLang = (value: unknown, fallback: Lang): Lang => {
    return typeof value === "string" && LANGS.includes(value as Lang) ? (value as Lang) : fallback;
  };

  const uiLanguage = asLang(body.uiLanguage, "bn");
  const questionLanguage = asLang(body.questionLanguage, "bn");
  const dailyGoal = Math.min(200, Math.max(5, Number(body.dailyGoal) || 20));
  const examDate =
    typeof body.examDate === "string" && body.examDate ? new Date(body.examDate) : null;

  const data = {
    uiLanguage,
    questionLanguage,
    showFrench: Boolean(body.showFrench),
    showTranslation: Boolean(body.showTranslation),
    dailyGoal,
    examDate: examDate && !Number.isNaN(examDate.getTime()) ? examDate : null,
    examReminderEnabled: Boolean(body.examReminderEnabled),
    streakReminderEnabled: Boolean(body.streakReminderEnabled),
  };

  await prisma.userSettings.upsert({
    where: { userId: session.user.id },
    update: data,
    create: { userId: session.user.id, ...data },
  });

  return NextResponse.json({ ok: true });
}
