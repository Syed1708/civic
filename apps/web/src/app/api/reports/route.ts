import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import {
  REPORT_MESSAGE_MAX,
  REPORT_MESSAGE_MIN,
  isReportReason,
} from "@/lib/report-shared";

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const rateBuckets = new Map<string, number[]>();

function allowAnonymousReport(ip: string): boolean {
  const now = Date.now();
  const recent = (rateBuckets.get(ip) ?? []).filter((time) => now - time < RATE_LIMIT_WINDOW_MS);
  if (recent.length >= RATE_LIMIT_MAX) {
    rateBuckets.set(ip, recent);
    return false;
  }
  recent.push(now);
  rateBuckets.set(ip, recent);

  if (rateBuckets.size > 5000) {
    for (const [key, times] of rateBuckets) {
      if (times.every((time) => now - time >= RATE_LIMIT_WINDOW_MS)) {
        rateBuckets.delete(key);
      }
    }
  }
  return true;
}

export async function POST(request: Request) {
  let body: { questionId?: unknown; reason?: unknown; message?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const questionId = typeof body.questionId === "string" ? body.questionId.trim() : "";
  if (!questionId || questionId.length > 64) {
    return NextResponse.json({ error: "invalid_question" }, { status: 400 });
  }
  if (!isReportReason(body.reason)) {
    return NextResponse.json({ error: "invalid_reason" }, { status: 400 });
  }
  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (message.length < REPORT_MESSAGE_MIN || message.length > REPORT_MESSAGE_MAX) {
    return NextResponse.json({ error: "invalid_message" }, { status: 400 });
  }

  const session = await getSession();
  const userId = session?.user?.id ?? null;

  if (!userId) {
    const forwarded = request.headers.get("x-forwarded-for") ?? "";
    const ip =
      forwarded.split(",")[0]?.trim() || request.headers.get("x-real-ip") || "unknown";
    if (!allowAnonymousReport(ip)) {
      return NextResponse.json({ error: "rate_limited" }, { status: 429 });
    }
  }

  const question = await prisma.question.findUnique({
    where: { id: questionId },
    select: { id: true, status: true },
  });
  if (!question || question.status !== "PUBLISHED") {
    return NextResponse.json({ error: "question_not_found" }, { status: 404 });
  }

  if (userId) {
    const existing = await prisma.report.findFirst({
      where: { questionId, userId, status: "OPEN" },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "report_duplicate", id: existing.id },
        { status: 409 },
      );
    }
  }

  const report = await prisma.report.create({
    data: { questionId, userId, reason: body.reason, message },
    select: { id: true },
  });

  return NextResponse.json({ id: report.id }, { status: 201 });
}
