import Link from "next/link";
import type { ReactNode } from "react";

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 border-b border-[#E5EAE7] bg-white px-4 py-5 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          {eyebrow && (
            <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#087E73]">
              {eyebrow}
            </p>
          )}
          <h1 className="mt-0.5 text-xl font-black tracking-tight text-[#26332F] sm:text-2xl">
            {title}
          </h1>
          {description && (
            <p className="mt-1 max-w-2xl text-sm leading-6 text-[#78847F]">
              {description}
            </p>
          )}
        </div>
        {actions && (
          <div className="flex flex-wrap items-center gap-2">{actions}</div>
        )}
      </div>
    </div>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={
        "rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_1px_2px_rgba(38,51,47,0.04)] " +
        className
      }
    >
      {children}
    </div>
  );
}

export function Stat({
  label,
  value,
  hint,
  href,
}: {
  label: string;
  value: string | number;
  hint?: string;
  href?: string;
}) {
  const body = (
    <>
      <p className="text-[10px] font-bold uppercase tracking-[0.12em] text-[#9AA5A0]">
        {label}
      </p>
      <p className="mt-1 text-2xl font-black text-[#26332F]">{value}</p>
      {hint && <p className="mt-0.5 text-xs text-[#78847F]">{hint}</p>}
    </>
  );
  if (href) {
    return (
      <Link
        href={href}
        className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_1px_2px_rgba(38,51,47,0.04)] transition-colors hover:border-[#087E73]"
      >
        {body}
      </Link>
    );
  }
  return (
    <div className="rounded-2xl border border-[#E5EAE7] bg-white p-4 shadow-[0_1px_2px_rgba(38,51,47,0.04)]">
      {body}
    </div>
  );
}

const BADGE_STYLES = {
  teal: "bg-[#E8F5F2] text-[#05584F]",
  coral: "bg-[#FDECE8] text-[#B83824]",
  amber: "bg-[#FFF4E0] text-[#8A5A00]",
  gray: "bg-[#F1F4F2] text-[#5C6964]",
  blue: "bg-[#EAF1FB] text-[#22548A]",
};

export function Badge({
  children,
  tone = "gray",
}: {
  children: ReactNode;
  tone?: keyof typeof BADGE_STYLES;
}) {
  return (
    <span
      className={
        "inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold " +
        BADGE_STYLES[tone]
      }
    >
      {children}
    </span>
  );
}

export function EmptyState({
  title,
  description,
  actionHref,
  actionLabel,
}: {
  title: string;
  description: string;
  actionHref?: string;
  actionLabel?: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-[#D9E2DD] bg-white px-5 py-10 text-center">
      <p className="text-sm font-bold text-[#26332F]">{title}</p>
      <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-[#78847F]">
        {description}
      </p>
      {actionHref && actionLabel && (
        <Link
          href={actionHref}
          className="mt-4 inline-flex min-h-10 items-center justify-center rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62]"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}

export function Field({
  label,
  children,
  hint,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-bold text-[#5C6964]">{label}</span>
      {children}
      {hint && (
        <span className="mt-1 block text-[11px] text-[#9AA5A0]">{hint}</span>
      )}
    </label>
  );
}

export function BoxedNotice({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-xl border border-[#D7E8E3] bg-[#F0F8F6] px-3 py-2.5 text-[11px] leading-5 text-[#05584F]">
      {children}
    </div>
  );
}

export const inputClass =
  "min-h-10 w-full rounded-xl border border-[#D9E2DD] bg-white px-3 py-2 text-sm text-[#26332F] outline-none focus:border-[#087E73] disabled:opacity-60";

export const buttonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-[#087E73] px-4 text-xs font-bold text-white hover:bg-[#066B62] disabled:opacity-60";

export const secondaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-[#D9E2DD] bg-white px-4 text-xs font-bold text-[#26332F] hover:border-[#087E73]";

export function FilterLink({
  href,
  active,
  children,
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={
        "inline-flex min-h-8 items-center rounded-lg px-3 text-[11px] font-bold transition-colors " +
        (active
          ? "bg-[#087E73] text-white"
          : "border border-[#D9E2DD] bg-white text-[#5C6964] hover:border-[#087E73]")
      }
    >
      {children}
    </Link>
  );
}
