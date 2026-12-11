import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2", className)}>
      <span className="relative grid size-9 place-items-center overflow-hidden rounded-xl bg-gradient-to-br from-brand-700 via-brand-800 to-stone-900 shadow-sm">
        <span className="absolute inset-0 opacity-40 [background:radial-gradient(circle_at_75%_15%,var(--color-brand-400),transparent_60%)]" />
        <svg viewBox="0 0 24 24" className="relative size-5 text-white" aria-hidden>
          <path
            d="M4 5.5h16M12 5.5V19M8 19h8M6.5 9.5h11"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            fill="none"
          />
        </svg>
      </span>
      <span className="text-[17px] font-extrabold tracking-tight text-ink">Civic</span>
    </span>
  );
}
