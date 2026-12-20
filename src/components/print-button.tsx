"use client";

export function PrintButton({ className, label = "Print receipt" }: { className?: string; label?: string }) {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className={className ?? "inline-flex min-h-11 items-center rounded-xl bg-brand-500 px-4 text-sm font-semibold text-white hover:bg-brand-600"}
    >
      {label}
    </button>
  );
}
