import "server-only";
import { randomUUID } from "node:crypto";
import type Stripe from "stripe";
import { prisma } from "@civic/db";
import { getAppUrl, getPremiumPriceId, getStripe, isStripeConfigured } from "@/lib/stripe";
import {
  LEGAL_VERSION,
  PREMIUM_ACCESS_MONTHS,
  PREMIUM_CURRENCY,
  PREMIUM_PRICE_CENTS,
  addMonthsClamped,
} from "@/lib/premium-shared";

export interface CreateCheckoutParams {
  userId: string;
  email: string;
  lang: string;
  termsAcceptedAt: Date;
  withdrawalWaivedAt: Date;
  returnUrls?: { success: string; cancel: string };
}

export async function createPremiumCheckout(params: CreateCheckoutParams) {
  const stripe = getStripe();
  const priceId = getPremiumPriceId();
  const appUrl = getAppUrl();
  const paymentId = randomUUID();
  const successUrl =
    params.returnUrls?.success ??
    `${appUrl}/premium?checkout=success&session_id={CHECKOUT_SESSION_ID}`;
  const cancelUrl = params.returnUrls?.cancel ?? `${appUrl}/premium?checkout=cancelled`;

  const metadata = {
    userId: params.userId,
    paymentId,
    termsVersion: LEGAL_VERSION,
    termsAcceptedAt: params.termsAcceptedAt.toISOString(),
    withdrawalWaivedAt: params.withdrawalWaivedAt.toISOString(),
  };

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    line_items: [{ price: priceId, quantity: 1 }],
    client_reference_id: params.userId,
    customer_email: params.email,
    metadata,
    payment_intent_data: { metadata },
    invoice_creation: {
      enabled: true,
      invoice_data: {
        description: "Civic — Accès Premium 3 mois",
        metadata,
      },
    },
    success_url: successUrl,
    cancel_url: cancelUrl,
    locale: params.lang === "fr" ? "fr" : params.lang === "en" ? "en" : "auto",
  });

  try {
    await prisma.payment.create({
      data: {
        id: paymentId,
        userId: params.userId,
        provider: "stripe",
        providerRef: session.id,
        amountCents: session.amount_total ?? PREMIUM_PRICE_CENTS,
        currency: (session.currency ?? PREMIUM_CURRENCY).toUpperCase(),
        status: "pending",
        plan: "PREMIUM_QUARTERLY",
        customerEmail: session.customer_details?.email ?? session.customer_email ?? params.email,
        termsVersion: LEGAL_VERSION,
        termsAcceptedAt: params.termsAcceptedAt,
        withdrawalWaivedAt: params.withdrawalWaivedAt,
      },
    });
  } catch (error) {
    console.error("Failed to record pending Stripe payment", error);
  }

  return session.url;
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

function checkoutBase(
  entitlements: { currentPeriodEnd: Date | null }[],
  now: Date,
): Date {
  let base = now;
  for (const entitlement of entitlements) {
    if (entitlement.currentPeriodEnd && entitlement.currentPeriodEnd > base) {
      base = entitlement.currentPeriodEnd;
    }
  }
  return base;
}

function invoiceIdFromSession(session: Stripe.Checkout.Session): string | null {
  if (!session.invoice) return null;
  return typeof session.invoice === "string" ? session.invoice : session.invoice.id;
}

function invoiceFields(invoice: Stripe.Invoice) {
  return {
    invoiceId: invoice.id,
    invoiceNumber: invoice.number ?? null,
    invoiceHostedUrl: invoice.hosted_invoice_url ?? null,
    invoicePdfUrl: invoice.invoice_pdf ?? null,
    invoiceStatus: invoice.status ?? null,
  };
}

async function captureSessionInvoice(paymentId: string, invoiceId: string) {
  if (!isStripeConfigured()) return;
  try {
    const invoice = await getStripe().invoices.retrieve(invoiceId);
    await prisma.payment.update({
      where: { id: paymentId },
      data: invoiceFields(invoice),
    });
  } catch (error) {
    console.error("Failed to capture Stripe invoice", error);
  }
}

export async function fulfillCheckoutSession(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return null;
  }

  const userId = session.metadata?.userId ?? session.client_reference_id ?? undefined;
  if (!userId) throw new Error("missing userId on checkout session");

  const meta = session.metadata ?? {};
  const now = new Date();
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);
  const customerEmail = session.customer_details?.email ?? session.customer_email ?? null;

  const payment = await prisma.$transaction(async (tx) => {
    const byRef = await tx.payment.findUnique({ where: { providerRef: session.id } });
    const byMetaId =
      !byRef && meta.paymentId
        ? await tx.payment.findUnique({ where: { id: meta.paymentId } })
        : null;
    const existing = byRef ?? byMetaId;

    const paidData = {
      provider: "stripe",
      providerRef: session.id,
      providerPaymentRef: paymentIntentId,
      amountCents: session.amount_total ?? PREMIUM_PRICE_CENTS,
      currency: (session.currency ?? PREMIUM_CURRENCY).toUpperCase(),
      status: "paid",
      plan: "PREMIUM_QUARTERLY" as const,
      customerEmail: customerEmail ?? existing?.customerEmail ?? null,
      termsVersion: existing?.termsVersion ?? meta.termsVersion ?? LEGAL_VERSION,
      termsAcceptedAt: existing?.termsAcceptedAt ?? parseDate(meta.termsAcceptedAt),
      withdrawalWaivedAt: existing?.withdrawalWaivedAt ?? parseDate(meta.withdrawalWaivedAt),
    };

    const saved = existing
      ? await tx.payment.update({ where: { id: existing.id }, data: paidData })
      : await tx.payment.create({
          data: {
            ...(meta.paymentId ? { id: meta.paymentId } : {}),
            userId,
            ...paidData,
          },
        });

    const existingEntitlement = await tx.entitlement.findFirst({
      where: { userId, provider: "stripe", providerRef: session.id },
      select: { id: true },
    });

    if (!existingEntitlement) {
      const active = await tx.entitlement.findMany({
        where: { userId, status: "active", plan: { not: "FREE" } },
        select: { currentPeriodEnd: true },
      });
      const base = checkoutBase(active, now);
      const currentPeriodEnd = addMonthsClamped(base, PREMIUM_ACCESS_MONTHS);

      await tx.entitlement.create({
        data: {
          userId,
          plan: "PREMIUM_QUARTERLY",
          status: "active",
          provider: "stripe",
          providerRef: session.id,
          currentPeriodEnd,
        },
      });
    }

    return saved;
  });

  if (session.invoice && typeof session.invoice !== "string") {
    try {
      await prisma.payment.update({
        where: { id: payment.id },
        data: invoiceFields(session.invoice),
      });
    } catch (error) {
      console.error("Failed to store Stripe invoice fields", error);
    }
  } else {
    const invoiceId = invoiceIdFromSession(session);
    if (invoiceId) await captureSessionInvoice(payment.id, invoiceId);
  }

  return payment;
}

export async function markCheckoutSessionExpired(session: Stripe.Checkout.Session) {
  await prisma.payment.updateMany({
    where: { providerRef: session.id, status: "pending" },
    data: { status: "expired" },
  });
}

export async function markCheckoutSessionFailed(session: Stripe.Checkout.Session) {
  await prisma.payment.updateMany({
    where: { providerRef: session.id, status: "pending" },
    data: { status: "failed" },
  });
}

export async function syncInvoiceFromStripe(invoice: Stripe.Invoice) {
  const metaPaymentId = invoice.metadata?.paymentId;
  let payment = await prisma.payment.findUnique({ where: { invoiceId: invoice.id } });
  if (!payment && metaPaymentId) {
    payment = await prisma.payment.findUnique({ where: { id: metaPaymentId } });
  }
  if (!payment) return null;

  return prisma.payment.update({
    where: { id: payment.id },
    data: invoiceFields(invoice),
  });
}

export async function ensurePaymentInvoice(paymentId: string) {
  const payment = await prisma.payment.findUnique({ where: { id: paymentId } });
  if (!payment) return null;
  if (payment.invoiceHostedUrl && payment.invoicePdfUrl) return payment;
  if (!isStripeConfigured()) return payment;

  try {
    const stripe = getStripe();
    let invoice: Stripe.Invoice | null = null;

    if (payment.invoiceId) {
      invoice = await stripe.invoices.retrieve(payment.invoiceId);
    } else if (payment.providerRef.startsWith("cs_")) {
      const session = await stripe.checkout.sessions.retrieve(payment.providerRef, {
        expand: ["invoice"],
      });
      if (session.invoice) {
        invoice =
          typeof session.invoice === "string"
            ? await stripe.invoices.retrieve(session.invoice)
            : session.invoice;
      }
    }

    if (!invoice) return payment;
    return await prisma.payment.update({
      where: { id: payment.id },
      data: invoiceFields(invoice),
    });
  } catch (error) {
    console.error("Failed to sync Stripe invoice", error);
    return payment;
  }
}

export async function syncCheckoutSession(sessionId: string, userId: string) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId, {
    expand: ["invoice"],
  });
  const owner = session.metadata?.userId ?? session.client_reference_id;
  if (owner !== userId) return { confirmed: false };
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return { confirmed: false };
  }
  await fulfillCheckoutSession(session);
  return { confirmed: true };
}

export async function handleStripeRefund(paymentIntentId: string) {
  const payment = await prisma.payment.findFirst({
    where: { providerPaymentRef: paymentIntentId },
  });
  if (!payment) return;

  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await tx.payment.update({
      where: { id: payment.id },
      data: { status: "refunded", refundedAt: now },
    });
    await tx.entitlement.updateMany({
      where: {
        provider: "stripe",
        providerRef: payment.providerRef,
        userId: payment.userId,
      },
      data: { status: "revoked", currentPeriodEnd: now },
    });
  });
}
