import Link from "next/link";

export type AreaLink = {
  name: string;
  href: string;
  count: number;
};

export function AreaGrid({ items }: { items: AreaLink[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {items.map((item) => (
        <li key={item.href}>
          <Link
            href={item.href}
            className="flex min-h-11 items-center justify-between rounded-xl border border-border bg-white px-3 py-2.5 text-sm transition-colors hover:border-brand-400 hover:bg-brand-50    "
          >
            <span className="font-medium text-ink ">
              {item.name}
            </span>
            <span className="text-xs text-muted">
              {item.count} {item.count === 1 ? "listing" : "listings"}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
