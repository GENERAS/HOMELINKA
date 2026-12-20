import type { ComponentProps } from "react";

export const labelClass =
  "mb-1 block text-xs font-semibold uppercase tracking-wide text-muted";

export const fieldClass =
  "min-h-11 w-full rounded-md border border-border-strong bg-white px-3 py-2.5 text-base text-ink outline-none transition-colors placeholder:text-muted focus:border-brand-500 focus:ring-3 focus:ring-brand-100 disabled:cursor-not-allowed disabled:opacity-60";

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
