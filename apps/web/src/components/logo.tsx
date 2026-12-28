import { cn } from "@/lib/utils";

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <span className="relative grid size-9 place-items-center overflow-hidden rounded-[11px] bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 shadow-sm ring-1 ring-black/10 shadow-primary/25">
        <span className="absolute inset-x-0 top-0 h-1/2 bg-white/10" />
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
      <span className="font-display text-[1.42rem] font-semibold leading-none tracking-tight text-ink">
        Civic
      </span>
    </span>
  );
}
