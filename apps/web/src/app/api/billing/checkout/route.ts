import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { getLang } from "@/lib/lang";
import { checkRateLimit } from "@/lib/ip-rate-limit";
import { isStripeCheckoutEnabled } from "@/lib/stripe";
import { createPremiumCheckout } from "@/lib/billing";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session?.user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!isStripeCheckoutEnabled()) {
    return NextResponse.json({ error: "stripe_unavailable" }, { status: 503 });
  }

  if (!(await checkRateLimit(`checkout:${session.user.id}`, 10, 10 * 60 * 1000))) {
    return NextResponse.json({ error: "rate_limited" }, { status: 429 });
  }

  let payload: { acceptTerms?: unknown; waiveWithdrawal?: unknown; platform?: unknown };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "invalid body" }, { status: 400 });
  }

  if (payload.acceptTerms !== true) {
    return NextResponse.json({ error: "terms required" }, { status: 422 });
  }
  if (payload.waiveWithdrawal !== true) {
    return NextResponse.json({ error: "withdrawal waiver required" }, { status: 422 });
  }

  try {
    const now = new Date();
    const lang = await getLang();
    const mobileScheme = (process.env.MOBILE_SCHEME ?? "civic").trim() || "civic";
    const returnUrls =
      payload.platform === "mobile"
        ? {
            success: `${mobileScheme}://premium?checkout=success&session_id={CHECKOUT_SESSION_ID}`,
            cancel: `${mobileScheme}://premium?checkout=cancelled`,
          }
        : undefined;
    const url = await createPremiumCheckout({
      userId: session.user.id,
      email: session.user.email,
      lang,
      termsAcceptedAt: now,
      withdrawalWaivedAt: now,
      returnUrls,
    });
    if (!url) return NextResponse.json({ error: "stripe_unavailable" }, { status: 503 });
    return NextResponse.json({ url });
  } catch (error) {
    console.error("Stripe checkout error", error);
    const message = error instanceof Error && error.message === "stripe_unavailable"
      ? "stripe_unavailable"
      : "error";
    const status = message === "stripe_unavailable" ? 503 : 400;
    return NextResponse.json({ error: message }, { status });
  }
}
