import { cn } from "@/lib/utils";

export function Badge({
  className,
  tone = "neutral",
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & {
  tone?: "neutral" | "brand" | "ok" | "bad";
}) {
  const tones = {
    neutral: "bg-stone-100 text-ink-soft border-stone-200",
    brand: "bg-brand-50 text-brand-800 border-brand-200",
    ok: "bg-ok-50 text-ok-700 border-green-200",
    bad: "bg-bad-50 text-bad-700 border-red-200",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold",
        tones[tone],
        className,
      )}
      {...props}
    />
  );
}
