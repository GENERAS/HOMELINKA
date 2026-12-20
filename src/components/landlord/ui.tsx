import type { ReactNode } from "react";

export function formatRwf(value: number | null | undefined): string {
  return `${Number(value ?? 0).toLocaleString("en-US")} RWF`;
}

export function formatDate(
  value: Date | string | null | undefined,
  withTime = false,
): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  return withTime
    ? date.toLocaleString("en-GB", { dateStyle: "medium", timeStyle: "short" })
    : date.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
}

export function statusTone(status: string): string {
  const value = status.toLowerCase();
  if (
    ["available", "approved", "active", "verified", "resolved", "closed", "completed"].includes(
      value,
    )
  ) {
    return "border-emerald-200 bg-emerald-50 text-emerald-700";
  }
  if (
    [
      "pending",
      "under_review",
      "confirmation_required",
      "submitted",
      "in_review",
      "open",
      "draft",
    ].includes(value)
  ) {
    return "border-amber-200 bg-amber-50 text-amber-700";
  }
  if (
    ["requires_correction", "rejected", "suspended", "failed"].includes(value)
  ) {
    return "border-red-200 bg-red-50 text-red-700";
  }
  if (["rented", "expired", "temporarily_unavailable"].includes(value)) {
    return "border-slate-200 bg-slate-50 text-slate-600";
  }
  return "border-[#E5EAE7] bg-[#F7F8F7] text-[#5C6964]";
}

export function Badge({ label, tone }: { label: string; tone?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize ${tone ?? statusTone(label)}`}
    >
      {label.replaceAll("_", " ")}
    </span>
  );
}

export function StatStrip({
  items,
}: {
  items: { label: string; value: string | number; hint?: string }[];
}) {
  return (
    <div
      className={`grid grid-cols-2 gap-2 ${
        items.length > 4 ? "sm:grid-cols-3 lg:grid-cols-6" : "sm:grid-cols-4"
      }`}
    >
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-xl border border-[#E5EAE7] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(38,51,47,0.04)]"
        >
          <p className="text-[11px] font-semibold text-[#78847F]">
            {item.label}
          </p>
          <p className="mt-0.5 text-xl font-black tabular-nums text-[#26332F]">
            {item.value}
          </p>
          {item.hint && (
            <p className="text-[10px] text-[#9AA5A0]">{item.hint}</p>
          )}
        </div>
      ))}
    </div>
  );
}

export function Panel({
  title,
  description,
  action,
  children,
  className,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={
        "rounded-xl border border-[#E5EAE7] bg-white shadow-[0_1px_2px_rgba(38,51,47,0.04)] " +
        (className ?? "")
      }
    >
      {(title || action) && (
        <div className="flex items-start justify-between gap-3 border-b border-[#F1F4F2] px-4 py-3">
          <div className="min-w-0">
            {title && (
              <h2 className="text-sm font-black text-[#26332F]">{title}</h2>
            )}
            {description && (
              <p className="mt-0.5 text-xs text-[#78847F]">{description}</p>
            )}
          </div>
          {action && <div className="shrink-0">{action}</div>}
        </div>
      )}
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Empty({ text, action }: { text: string; action?: ReactNode }) {
  return (
    <div className="rounded-lg border border-dashed border-[#D7DEDA] px-4 py-8 text-center">
      <p className="text-xs text-[#78847F]">{text}</p>
      {action && <div className="mt-3 flex justify-center">{action}</div>}
    </div>
  );
}

export function SectionLink({
  href,
  children,
}: {
  href: string;
  children: ReactNode;
}) {
  return (
    <a
      href={href}
      className="text-[11px] font-bold text-[#087E73] hover:text-[#05584F]"
    >
      {children}
    </a>
  );
}
