import type { Lang } from "@civic/core";
import type { TranslationKey } from "@civic/i18n";
import { INTL_LOCALES } from "@/lib/premium-shared";

export const PAYMENT_STATUSES = ["pending", "paid", "refunded", "expired", "failed"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

export function isPaymentStatus(value: unknown): value is PaymentStatus {
  return typeof value === "string" && PAYMENT_STATUSES.includes(value as PaymentStatus);
}

export function paymentStatusKey(status: string): TranslationKey {
  switch (status) {
    case "paid":
      return "payment.status.paid";
    case "refunded":
      return "payment.status.refunded";
    case "expired":
      return "payment.status.expired";
    case "failed":
      return "payment.status.failed";
    default:
      return "payment.status.pending";
  }
}

export function paymentStatusTone(status: string): "neutral" | "brand" | "ok" | "bad" {
  switch (status) {
    case "paid":
      return "ok";
    case "failed":
      return "bad";
    case "pending":
      return "brand";
    default:
      return "neutral";
  }
}

export function formatMoney(cents: number, currency: string, lang: Lang): string {
  return new Intl.NumberFormat(INTL_LOCALES[lang], {
    style: "currency",
    currency: currency || "EUR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}
