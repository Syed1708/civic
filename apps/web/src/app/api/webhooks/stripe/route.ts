import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { getStripe } from "@/lib/stripe";
import {
  fulfillCheckoutSession,
  handleStripeRefund,
  markCheckoutSessionExpired,
  markCheckoutSessionFailed,
  syncInvoiceFromStripe,
} from "@/lib/billing";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) {
    return NextResponse.json({ error: "invalid webhook" }, { status: 400 });
  }

  const payload = await request.text();
  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(payload, signature, secret);
  } catch (error) {
    console.error("Stripe webhook signature error", error);
    return NextResponse.json({ error: "invalid signature" }, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
      case "checkout.session.async_payment_succeeded":
        await fulfillCheckoutSession(event.data.object as Stripe.Checkout.Session);
        break;
      case "checkout.session.expired":
        await markCheckoutSessionExpired(event.data.object as Stripe.Checkout.Session);
        break;
      case "checkout.session.async_payment_failed":
        await markCheckoutSessionFailed(event.data.object as Stripe.Checkout.Session);
        break;
      case "charge.refunded": {
        const charge = event.data.object as Stripe.Charge;
        if (
          (charge.refunded || charge.amount_refunded > 0) &&
          typeof charge.payment_intent === "string"
        ) {
          await handleStripeRefund(charge.payment_intent);
        }
        break;
      }
      case "invoice.finalized":
      case "invoice.paid":
        await syncInvoiceFromStripe(event.data.object as Stripe.Invoice);
        break;
      default:
        break;
    }
    return NextResponse.json({ received: true });
  } catch (error) {
    console.error("Stripe webhook handling error", error);
    return NextResponse.json({ error: "webhook handler failed" }, { status: 500 });
  }
}
