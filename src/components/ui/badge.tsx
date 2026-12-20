import type { ReactNode } from "react";

export type BadgeTone =
  | "brand"
  | "coral"
  | "success"
  | "warning"
  | "error"
  | "info"
  | "neutral";

const tones: Record<BadgeTone, string> = {
  brand: "border-brand-100 bg-brand-50 text-brand-700",
  coral: "border-coral-100 bg-coral-50 text-coral-700",
  success: "border-success-50 bg-success-50 text-success",
  warning: "border-warning-50 bg-warning-50 text-warning",
  error: "border-error-50 bg-error-50 text-error",
  info: "border-info-50 bg-info-50 text-info",
  neutral: "border-border bg-surface-muted text-secondary",
};

export function Badge({
  tone = "neutral",
  children,
  className = "",
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-bold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
