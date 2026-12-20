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
  brand: "bg-brand-50 text-brand-700",
  coral: "bg-coral-50 text-coral-700",
  success: "bg-success-50 text-success",
  warning: "bg-warning-50 text-warning",
  error: "bg-error-50 text-error",
  info: "bg-info-50 text-info",
  neutral: "bg-surface-muted text-secondary",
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
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}
