import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import { translator } from "@civic/i18n";
import { isEmailConfigured, emailLayout, escapeHtml, sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/stripe";
import { INTL_LOCALES } from "@/lib/premium-shared";

const DAY_MS = 24 * 60 * 60 * 1000;

const REMINDER_TYPES = {
  premiumExpiry: "premium_expiry",
  examReminder: "exam_date",
  streakReminder: "streak",
} as const;

type ReminderType = (typeof REMINDER_TYPES)[keyof typeof REMINDER_TYPES];

async function claimReminder(userId: string, type: ReminderType, sentOn: string): Promise<boolean> {
  try {
    await prisma.reminderLog.create({ data: { userId, type, sentOn } });
    return true;
  } catch (error) {
    if ((error as { code?: string }).code === "P2002") return false;
    throw error;
  }
}

async function releaseReminder(userId: string, type: ReminderType, sentOn: string): Promise<void> {
  try {
    await prisma.reminderLog.delete({
      where: { userId_type_sentOn: { userId, type, sentOn } },
    });
  } catch {
    // Best-effort: the reminder will simply not retry until the next day.
  }
}

function dayDifference(target: Date, from: Date): number {
  const a = Date.UTC(target.getUTCFullYear(), target.getUTCMonth(), target.getUTCDate());
  const b = Date.UTC(from.getUTCFullYear(), from.getUTCMonth(), from.getUTCDate());
  return Math.round((a - b) / DAY_MS);
}

function asLang(value: string | null | undefined): Lang {
  return value && value in INTL_LOCALES ? (value as Lang) : "fr";
}

function localeFor(value: string | null | undefined): string {
  return INTL_LOCALES[asLang(value)];
}

function formatDate(locale: string, date: Date): string {
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function greetingFor(
  tr: ReturnType<typeof translator>,
  name: string | null | undefined,
): string {
  return escapeHtml(name ? tr("email.greeting", { name }) : tr("email.greetingAnon"));
}

export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "cron_unavailable" }, { status: 503 });
  }
  const provided =
    request.headers.get("authorization") === `Bearer ${secret}` ||
    request.headers.get("x-cron-secret") === secret;
  if (!provided) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (!isEmailConfigured()) {
    return NextResponse.json({ error: "email_unavailable" }, { status: 503 });
  }

  const now = new Date();
  const dayKey = now.toISOString().slice(0, 10);
  const baseUrl = getAppUrl();
  const sent = { premiumExpiry: 0, examReminder: 0, streakReminder: 0 };

  // Premium expiry: 3 days before the furthest active expiry.
  const activeEntitlements = await prisma.entitlement.findMany({
    where: { status: "active", plan: { not: "FREE" }, currentPeriodEnd: { gt: now } },
    select: { userId: true, currentPeriodEnd: true },
  });
  const expiryByUser = new Map<string, Date>();
  for (const row of activeEntitlements) {
    if (!row.currentPeriodEnd) continue;
    const current = expiryByUser.get(row.userId);
    if (!current || row.currentPeriodEnd > current) {
      expiryByUser.set(row.userId, row.currentPeriodEnd);
    }
  }
  const dueExpiry = [...expiryByUser.entries()].filter(
    ([, end]) => dayDifference(end, now) === 3,
  );
  if (dueExpiry.length > 0) {
    const users = await prisma.user.findMany({
      where: { id: { in: dueExpiry.map(([userId]) => userId) }, status: "ACTIVE" },
      select: {
        id: true,
        email: true,
        name: true,
        settings: { select: { uiLanguage: true } },
      },
    });
    const byId = new Map(users.map((user) => [user.id, user]));
    for (const [userId, end] of dueExpiry) {
      const user = byId.get(userId);
      if (!user?.email) continue;
      const type = REMINDER_TYPES.premiumExpiry;
      if (!(await claimReminder(userId, type, dayKey))) continue;
      const lang = asLang(user.settings?.uiLanguage);
      const tr = translator(lang);
      const ok = await sendEmail({
        to: user.email,
        subject: tr("email.reminderPremiumSubject"),
        html: emailLayout(
          tr("email.reminderPremiumTitle"),
          [
            greetingFor(tr, user.name),
            tr("email.reminderPremiumBody", {
              date: `<strong>${escapeHtml(formatDate(localeFor(lang), end))}</strong>`,
            }),
            tr("email.reminderPremiumContinue"),
          ],
          { href: `${baseUrl}/premium`, label: tr("email.reminderPremiumCta") },
          lang,
        ),
      });
      if (ok) sent.premiumExpiry++;
      else await releaseReminder(userId, type, dayKey);
    }
  }

  // Exam date reminders.
  const examSettings = await prisma.userSettings.findMany({
    where: {
      examDate: { not: null },
      examReminderEnabled: true,
      user: { status: "ACTIVE" },
    },
    select: {
      userId: true,
      examDate: true,
      examReminderDays: true,
      uiLanguage: true,
      user: { select: { email: true, name: true } },
    },
  });
  for (const row of examSettings) {
    if (!row.examDate || !row.user.email) continue;
    if (dayDifference(row.examDate, now) !== row.examReminderDays) continue;
    const type = REMINDER_TYPES.examReminder;
    if (!(await claimReminder(row.userId, type, dayKey))) continue;
    const lang = asLang(row.uiLanguage);
    const tr = translator(lang);
    const ok = await sendEmail({
      to: row.user.email,
      subject: tr("email.reminderExamSubject"),
      html: emailLayout(
        tr("email.reminderExamTitle"),
        [
          greetingFor(tr, row.user.name),
          tr("email.reminderExamBody", {
            date: `<strong>${escapeHtml(formatDate(localeFor(lang), row.examDate))}</strong>`,
            days: row.examReminderDays,
          }),
          tr("email.reminderExamContinue"),
        ],
        { href: `${baseUrl}/exam`, label: tr("email.reminderExamCta") },
        lang,
      ),
    });
    if (ok) sent.examReminder++;
    else await releaseReminder(row.userId, type, dayKey);
  }

  // Streak reminders: last activity exactly 2 days ago.
  const streakSettings = await prisma.userSettings.findMany({
    where: { streakReminderEnabled: true, user: { status: "ACTIVE" } },
    select: {
      userId: true,
      uiLanguage: true,
      user: { select: { email: true, name: true } },
    },
  });
  if (streakSettings.length > 0) {
    const recent = await prisma.progress.groupBy({
      by: ["userId"],
      where: {
        userId: { in: streakSettings.map((row) => row.userId) },
        lastSeenAt: { not: null },
      },
      _max: { lastSeenAt: true },
    });
    const lastSeenByUser = new Map(
      recent.map((row) => [row.userId, row._max.lastSeenAt ?? null]),
    );
    for (const row of streakSettings) {
      const lastSeen = lastSeenByUser.get(row.userId);
      if (!lastSeen || !row.user.email) continue;
      if (dayDifference(now, lastSeen) !== 2) continue;
      const type = REMINDER_TYPES.streakReminder;
      if (!(await claimReminder(row.userId, type, dayKey))) continue;
      const lang = asLang(row.uiLanguage);
      const tr = translator(lang);
      const ok = await sendEmail({
        to: row.user.email,
        subject: tr("email.reminderStreakSubject"),
        html: emailLayout(
          tr("email.reminderStreakTitle"),
          [greetingFor(tr, row.user.name), tr("email.reminderStreakBody")],
          { href: `${baseUrl}/review`, label: tr("email.reminderStreakCta") },
          lang,
        ),
      });
      if (ok) sent.streakReminder++;
      else await releaseReminder(row.userId, type, dayKey);
    }
  }

  return NextResponse.json({ ok: true, sent });
}
