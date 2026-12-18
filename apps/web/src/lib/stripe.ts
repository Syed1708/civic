import "server-only";
import Stripe from "stripe";

let stripeClient: Stripe | null = null;

export function isStripeConfigured(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_PREMIUM_3M);
}

export function getStripe(): Stripe {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("stripe_unavailable");
  if (!stripeClient) stripeClient = new Stripe(key);
  return stripeClient;
}

export function getPremiumPriceId(): string {
  const priceId = process.env.STRIPE_PRICE_PREMIUM_3M;
  if (!priceId) throw new Error("stripe_unavailable");
  return priceId;
}

export function getAppUrl(): string {
  return (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(/\/$/, "");
}
