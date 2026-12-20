import type { ComponentProps } from "react";

export const labelClass =
  "mb-1.5 block text-[11px] font-black uppercase tracking-[0.14em] text-muted";

export const fieldClass =
  "min-h-12 w-full rounded-xl border border-border bg-white px-3.5 py-3 text-base text-ink shadow-sm outline-none transition-colors placeholder:text-muted focus:border-brand-500 focus:ring-4 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60";

export function Input({
  className = "",
  ...props
}: ComponentProps<"input">) {
  return <input className={`${fieldClass} ${className}`} {...props} />;
}

export function Textarea({
  className = "",
  ...props
}: ComponentProps<"textarea">) {
  return <textarea className={`${fieldClass} ${className}`} {...props} />;
}

export function Select({
  className = "",
  ...props
}: ComponentProps<"select">) {
  return <select className={`${fieldClass} ${className}`} {...props} />;
}
