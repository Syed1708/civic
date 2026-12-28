import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import type { Lang } from "@civic/core";
import { translator } from "@civic/i18n";
import { getSession } from "@/lib/session";
import {
  reviewAccessRequest,
  validateAccessRequestReview,
} from "@/lib/access-requests";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/stripe";

const LANGS: readonly Lang[] = ["fr", "bn", "en", "ar", "ps"];

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  const role = (session?.user as { role?: string } | undefined)?.role;
  if (!session?.user || role !== "ADMIN") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const { id } = await params;
  let payload: { action?: unknown; durationDays?: unknown; note?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  const problem = await validateAccessRequestReview(payload);
  if (problem) return NextResponse.json({ error: problem }, { status: 422 });

  try {
    const updated = await reviewAccessRequest(session.user.id, id, {
      action: payload.action === "approve" ? "approve" : "deny",
      durationDays: typeof payload.durationDays === "number" ? payload.durationDays : null,
      note: typeof payload.note === "string" ? payload.note : null,
    });

    const user = await prisma.user.findUnique({
      where: { id: updated.userId },
      select: {
        email: true,
        name: true,
        settings: { select: { uiLanguage: true } },
      },
    });
    if (user?.email) {
      const approved = updated.status === "APPROVED";
      const rawLang = user.settings?.uiLanguage;
      const lang: Lang = LANGS.includes(rawLang as Lang) ? (rawLang as Lang) : "fr";
      const tr = translator(lang);
      const greeting = escapeHtml(
        user.name ? tr("email.greeting", { name: user.name }) : tr("email.greetingAnon"),
      );
      const note = updated.adminNote
        ? tr("email.accessNote", { note: escapeHtml(updated.adminNote) })
        : "";
      const paragraphs = approved
        ? [
            greeting,
            tr("email.accessApprovedBody", { note }),
            tr("email.accessApprovedContinue"),
          ]
        : [
            greeting,
            tr("email.accessDeniedBody", { note }),
            tr("email.accessDeniedContinue"),
          ];
      await sendEmail({
        to: user.email,
        subject: tr(approved ? "email.accessApprovedSubject" : "email.accessDeniedSubject"),
        html: emailLayout(
          tr(approved ? "email.accessApprovedTitle" : "email.accessDeniedTitle"),
          paragraphs,
          { href: `${getAppUrl()}/premium`, label: tr("email.accessCta") },
          lang,
        ),
      });
    }

    return NextResponse.json({ id: updated.id, status: updated.status });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "error" },
      { status: 400 },
    );
  }
}
