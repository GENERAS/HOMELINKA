import type { ReactNode } from "react";

type Tone = "success" | "warning" | "error" | "info";

const tones: Record<Tone, string> = {
  success: "border-success/25 bg-success-50 text-success",
  warning: "border-warning/25 bg-warning-50 text-warning",
  error: "border-error/25 bg-error-50 text-error",
  info: "border-info/25 bg-info-50 text-info",
};

export function Alert({
  tone = "info",
  title,
  children,
  className = "",
}: {
  tone?: Tone;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-xl border p-3 text-sm ${tones[tone]} ${className}`}
    >
      {title && <p className="font-semibold">{title}</p>}
      <div className={title ? "mt-1" : ""}>{children}</div>
    </div>
  );
}
