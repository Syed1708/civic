"use client";

import { Badge } from "@/components/ui/badge";
import { useLang } from "@/components/language-provider";
import { paymentStatusKey, paymentStatusTone } from "@/lib/billing-shared";
import { cn } from "@/lib/utils";

export function PaymentStatusBadge({ status, className }: { status: string; className?: string }) {
  const { t } = useLang();
  return (
    <Badge tone={paymentStatusTone(status)} className={cn("px-2 py-0 text-[10px]", className)}>
      {t(paymentStatusKey(status))}
    </Badge>
  );
}
