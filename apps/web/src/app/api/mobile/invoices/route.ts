import { NextResponse } from "next/server";
import { prisma } from "@civic/db";
import type { InvoiceListPayload } from "@civic/core";
import { ensurePaymentInvoice } from "@/lib/billing";
import { jsonError, requireMobileContext } from "@/lib/mobile-api";
import { isStripeConfigured } from "@/lib/stripe";

const PAGE_SIZE = 25;

export async function GET(request: Request) {
  const ctx = await requireMobileContext();
  if (!ctx) return jsonError("unauthorized", 401);

  const pageParam = Number(new URL(request.url).searchParams.get("page")) || 1;
  const total = await prisma.payment.count({ where: { userId: ctx.userId } });
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, Math.floor(pageParam)), totalPages);

  let payments = await prisma.payment.findMany({
    where: { userId: ctx.userId },
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  if (isStripeConfigured()) {
    const missing = payments
      .filter(
        (payment) =>
          (payment.status === "paid" || payment.status === "refunded") &&
          !(payment.invoiceHostedUrl && payment.invoicePdfUrl),
      )
      .slice(0, 10);
    if (missing.length > 0) {
      const synced = await Promise.all(
        missing.map((payment) => ensurePaymentInvoice(payment.id).catch(() => null)),
      );
      const byId = new Map<string, (typeof payments)[number]>();
      for (const payment of synced) {
        if (payment) byId.set(payment.id, payment);
      }
      payments = payments.map((payment) => byId.get(payment.id) ?? payment);
    }
  }

  const payload: InvoiceListPayload = {
    items: payments.map((payment) => ({
      id: payment.id,
      status: payment.status,
      plan: payment.plan,
      amountCents: payment.amountCents,
      currency: payment.currency,
      createdAt: payment.createdAt.toISOString(),
      customerEmail: payment.customerEmail,
      invoiceNumber: payment.invoiceNumber,
      hostedUrl: payment.invoiceHostedUrl,
      pdfUrl: payment.invoicePdfUrl,
    })),
    page,
    totalPages,
    total,
  };

  return NextResponse.json(payload);
}
