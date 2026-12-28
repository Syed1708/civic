import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { checkRateLimit, getClientIp } from "@/lib/ip-rate-limit";
import { isCaptchaConfigured, verifyCaptchaToken } from "@/lib/captcha";
import { B2B_LIMITS, isValidLeadEmail } from "@/lib/b2b-shared";

const RATE_LIMIT_MAX = 5;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

function trimText(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

export async function POST(request: Request) {
  let body: {
    orgName?: unknown;
    contactName?: unknown;
    email?: unknown;
    phone?: unknown;
    learners?: unknown;
    message?: unknown;
    captchaToken?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid_body" }, { status: 400 });
  }

  const orgName = trimText(body.orgName);
  if (orgName.length < B2B_LIMITS.orgName.min || orgName.length > B2B_LIMITS.orgName.max) {
    return NextResponse.json({ error: "invalid_org" }, { status: 400 });
  }
  const contactName = trimText(body.contactName);
  if (
    contactName.length < B2B_LIMITS.contactName.min ||
    contactName.length > B2B_LIMITS.contactName.max
  ) {
    return NextResponse.json({ error: "invalid_contact" }, { status: 400 });
  }
  const email = trimText(body.email).toLowerCase();
  if (!isValidLeadEmail(email)) {
    return NextResponse.json({ error: "invalid_email" }, { status: 400 });
  }
  const phoneRaw = trimText(body.phone);
  if (phoneRaw.length > B2B_LIMITS.phoneMax) {
    return NextResponse.json({ error: "invalid_phone" }, { status: 400 });
  }
  const message = trimText(body.message);
  if (message.length < B2B_LIMITS.message.min || message.length > B2B_LIMITS.message.max) {
    return NextResponse.json({ error: "invalid_message" }, { status: 400 });
  }

  let learners: number | null = null;
  if (body.learners !== undefined && body.learners !== null && body.learners !== "") {
    const parsed = typeof body.learners === "number" ? body.learners : Number(body.learners);
    if (!Number.isInteger(parsed) || parsed < 1 || parsed > B2B_LIMITS.learnersMax) {
      return NextResponse.json({ error: "invalid_learners" }, { status: 400 });
    }
    learners = parsed;
  }

  if (
    !(await checkRateLimit(`lead:${getClientIp(request)}`, RATE_LIMIT_MAX, RATE_LIMIT_WINDOW_MS))
  ) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  if (isCaptchaConfigured()) {
    const captchaToken = typeof body.captchaToken === "string" ? body.captchaToken : null;
    if (!(await verifyCaptchaToken(captchaToken, getClientIp(request)))) {
      return NextResponse.json({ error: "captcha_failed" }, { status: 400 });
    }
  }

  const lead = await prisma.b2BLead.create({
    data: {
      orgName,
      contactName,
      email,
      phone: phoneRaw || null,
      learners,
      message,
    },
    select: { id: true },
  });

  return NextResponse.json({ id: lead.id }, { status: 201 });
}
