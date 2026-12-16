import type { ReactNode } from "react";

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
}: {
  title: string;
  subtitle?: string;
  icon?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <header className="card overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-brand-50/40 p-5 sm:p-6">
        <div className="flex min-w-0 items-start gap-4">
          {icon ? (
            <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-brand-700 text-white">
              {icon}
            </span>
          ) : null}
          <div className="min-w-0">
            <h1 className="text-2xl font-extrabold tracking-tight text-ink">{title}</h1>
            {subtitle ? (
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted">{subtitle}</p>
            ) : null}
          </div>
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </header>
  );
}
