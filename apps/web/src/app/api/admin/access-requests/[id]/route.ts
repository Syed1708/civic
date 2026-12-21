import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import {
  reviewAccessRequest,
  validateAccessRequestReview,
} from "@/lib/access-requests";
import { emailLayout, escapeHtml, sendEmail } from "@/lib/email";
import { getAppUrl } from "@/lib/stripe";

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
      select: { email: true, name: true },
    });
    if (user?.email) {
      const approved = updated.status === "APPROVED";
      const greeting = `Bonjour${user.name ? ` ${escapeHtml(user.name)}` : ""},`;
      const note = updated.adminNote ? ` Note de l'équipe : ${escapeHtml(updated.adminNote)}` : "";
      const paragraphs = approved
        ? [
            greeting,
            `Votre demande d'accès gratuit à Civic a été <strong>approuvée</strong>.${note}`,
            "Vous pouvez maintenant accéder aux modules Premium et aux examens blancs.",
          ]
        : [
            greeting,
            `Votre demande d'accès gratuit à Civic a été <strong>refusée</strong>.${note}`,
            "Vous pouvez toujours utiliser le module gratuit et soumettre une nouvelle demande plus tard.",
          ];
      await sendEmail({
        to: user.email,
        subject: approved
          ? "Votre accès gratuit Civic est activé"
          : "Votre demande d'accès gratuit Civic",
        html: emailLayout(
          approved ? "Accès gratuit activé" : "Demande d'accès gratuit",
          paragraphs,
          { href: `${getAppUrl()}/premium`, label: "Ouvrir Civic" },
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
