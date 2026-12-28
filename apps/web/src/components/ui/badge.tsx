import { cn } from "@/lib/utils";

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "brand" | "ok" | "bad";
}) {
  const tones = {
    neutral: "bg-surface-strong text-ink-soft border-line",
    brand: "bg-brand-50 text-accent border-brand-200",
    ok: "bg-ok-50 text-ok-700 border-ok-200",
    bad: "bg-bad-50 text-bad-700 border-bad-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-[0.01em]",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
