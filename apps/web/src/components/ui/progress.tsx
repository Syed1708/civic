import { cn, percent } from "@/lib/utils";

export function Progress({
  value,
  max = 100,
  tone = "brand",
  className,
}: {
  value: number;
  max?: number;
  tone?: "brand" | "ok" | "bad";
  className?: string;
}) {
  const pct = Math.min(100, Math.max(0, percent(value, max)));
  const tones = {
    brand: "bg-primary",
    ok: "bg-ok-600",
    bad: "bg-bad-600",
  };

  return (
    <div
      className={cn("h-2 w-full overflow-hidden rounded-full bg-surface-strong", className)}
      role="progressbar"
      aria-valuenow={pct}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-500 ease-out",
          tones[tone],
        )}
        style={{ width: `${pct}%` }}
      />
    </div>
  );
}
