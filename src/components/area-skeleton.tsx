export function AreaSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-4 w-40 animate-pulse rounded bg-surface-muted " />
      <div className="space-y-2">
        <div className="h-7 w-64 animate-pulse rounded bg-surface-muted " />
        <div className="h-4 w-full animate-pulse rounded bg-surface-muted " />
      </div>
      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-11 animate-pulse rounded-xl bg-surface-muted "
          />
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="h-80 animate-pulse rounded-2xl bg-surface-muted "
          />
        ))}
      </div>
    </div>
  );
}
