export function PageHeaderSkeleton() {
  return (
    <div className="flex items-end justify-between gap-4 border-b border-line pb-5">
      <div className="flex min-w-0 flex-1 items-start gap-4">
        <div className="skeleton size-11 shrink-0 rounded-2xl" />
        <div className="min-w-0 flex-1 space-y-2.5">
          <div className="skeleton h-7 w-56 max-w-[60%]" />
          <div className="skeleton h-3.5 w-80 max-w-[85%]" />
        </div>
      </div>
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {Array.from({ length: count }).map((_, index) => (
        <div key={index} className="card space-y-3 p-5">
          <div className="flex items-center gap-3">
            <div className="skeleton size-9 shrink-0 rounded-xl" />
            <div className="skeleton h-4 w-28" />
          </div>
          <div className="skeleton h-8 w-16" />
          <div className="skeleton h-3 w-full" />
          <div className="skeleton h-3 w-2/3" />
        </div>
      ))}
    </div>
  );
}

export function ShellPageSkeleton() {
  return (
    <div className="animate-in space-y-6" role="status" aria-busy="true">
      <PageHeaderSkeleton />
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <div className="card space-y-4 p-5">
          <div className="skeleton h-4 w-32" />
          <div className="skeleton h-11 w-full" />
          <div className="skeleton h-11 w-full" />
          <div className="skeleton h-24 w-full" />
        </div>
        <div className="card space-y-4 p-5">
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-11 w-full" />
          <div className="skeleton h-3 w-3/4" />
          <div className="skeleton h-11 w-full" />
          <div className="skeleton h-3 w-2/3" />
        </div>
      </div>
      <CardGridSkeleton count={3} />
    </div>
  );
}

export function PublicPageSkeleton() {
  return (
    <div className="animate-in space-y-6" role="status" aria-busy="true">
      <div className="space-y-3">
        <div className="skeleton h-8 w-72 max-w-[70%]" />
        <div className="skeleton h-4 w-full max-w-2xl" />
        <div className="skeleton h-4 w-2/3 max-w-xl" />
      </div>
      <div className="card space-y-4 p-5 sm:p-6">
        <div className="skeleton h-5 w-40" />
        <div className="skeleton h-3 w-full" />
        <div className="skeleton h-3 w-5/6" />
        <div className="skeleton h-3 w-3/4" />
        <div className="skeleton h-11 w-40" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="card space-y-3 p-5">
            <div className="skeleton h-4 w-28" />
            <div className="skeleton h-3 w-full" />
            <div className="skeleton h-3 w-2/3" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function BrandLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-canvas" role="status" aria-busy="true">
      <div className="flex flex-col items-center gap-4">
        <span className="grid size-12 place-items-center rounded-2xl border border-brand-200/60 bg-primary font-display text-2xl font-semibold text-white shadow-sm">
          C
        </span>
        <div className="flex items-center gap-1.5">
          <span className="size-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.3s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-brand-400 [animation-delay:-0.15s]" />
          <span className="size-1.5 animate-bounce rounded-full bg-brand-300" />
        </div>
      </div>
    </div>
  );
}
