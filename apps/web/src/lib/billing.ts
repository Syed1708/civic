import "server-only";
import type Stripe from "stripe";
import { prisma } from "@civic/db";
import { getAppUrl, getPremiumPriceId, getStripe } from "@/lib/stripe";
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
}

export async function createPremiumCheckout(params: CreateCheckoutParams) {
  const stripe = getStripe();
  const priceId = getPremiumPriceId();
  const appUrl = getAppUrl();

  const metadata = {
    userId: params.userId,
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
    invoice_creation: { enabled: true },
    success_url: `${appUrl}/premium?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/premium?checkout=cancelled`,
    locale: params.lang === "fr" ? "fr" : params.lang === "en" ? "en" : "auto",
  });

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

export async function fulfillCheckoutSession(session: Stripe.Checkout.Session) {
  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return null;
  }

  const userId = session.metadata?.userId ?? session.client_reference_id ?? undefined;
  if (!userId) throw new Error("missing userId on checkout session");

  const existing = await prisma.payment.findUnique({ where: { providerRef: session.id } });
  if (existing) return null;

  const meta = session.metadata ?? {};
  const now = new Date();
  const paymentIntentId =
    typeof session.payment_intent === "string"
      ? session.payment_intent
      : (session.payment_intent?.id ?? null);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.create({
      data: {
        userId,
        provider: "stripe",
        providerRef: session.id,
        providerPaymentRef: paymentIntentId,
        amountCents: session.amount_total ?? PREMIUM_PRICE_CENTS,
        currency: (session.currency ?? PREMIUM_CURRENCY).toUpperCase(),
        status: "paid",
        plan: "PREMIUM_QUARTERLY",
        customerEmail: session.customer_details?.email ?? session.customer_email ?? null,
        termsVersion: meta.termsVersion ?? LEGAL_VERSION,
        termsAcceptedAt: parseDate(meta.termsAcceptedAt),
        withdrawalWaivedAt: parseDate(meta.withdrawalWaivedAt),
      },
    });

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

    return payment;
  });
}

export async function syncCheckoutSession(sessionId: string, userId: string) {
  const stripe = getStripe();
  const session = await stripe.checkout.sessions.retrieve(sessionId);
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
    await tx.payment.update({ where: { id: payment.id }, data: { status: "refunded" } });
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
