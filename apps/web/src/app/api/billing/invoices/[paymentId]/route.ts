import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import { getSession } from "@/lib/session";
import { ensurePaymentInvoice } from "@/lib/billing";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ paymentId: string }> },
) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const { paymentId } = await params;
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) {
    return NextResponse.json({ error: "invoice_not_found" }, { status: 404 });
  }

  const role = (session.user as { role?: string }).role;
  if (payment.userId !== session.user.id && role !== "ADMIN") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const synced = await ensurePaymentInvoice(payment.id);
  const target = new URL(request.url).searchParams.get("format") === "pdf"
    ? synced?.invoicePdfUrl
    : synced?.invoiceHostedUrl;

  if (!target) {
    return NextResponse.json({ error: "invoice_unavailable" }, { status: 404 });
  }

  return NextResponse.redirect(target, 303);
}
