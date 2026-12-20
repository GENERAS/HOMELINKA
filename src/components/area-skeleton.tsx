export function AreaSkeleton() {
  return (
    <div className="space-y-6">
      <div className="h-4 w-40 animate-pulse rounded bg-surface-muted " />
      <div className="space-y-2">
        <div className="h-7 w-64 animate-pulse rounded bg-surface-muted " />
        <div className="h-4 w-full animate-pulse rounded bg-surface-muted " />
      </div>
      <div className="h-14 animate-pulse rounded-2xl bg-surface-muted" />
      <div className="flex gap-2">
        {[0, 1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-11 w-24 shrink-0 animate-pulse rounded-full bg-surface-muted "
          />
        ))}
      </div>
      <div className="grid gap-4 xs:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="aspect-[4/3] animate-pulse rounded-2xl bg-surface-muted "
          />
        ))}
      </div>
    </div>
  );
}
