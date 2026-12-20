import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type Variant = "primary" | "secondary" | "tertiary" | "accent" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "border border-transparent bg-brand-600 text-white shadow-sm hover:bg-brand-700 hover:shadow-card active:bg-brand-800",
  secondary:
    "border border-border-strong bg-white text-ink hover:border-brand-300 hover:bg-brand-50 active:bg-brand-100",
  tertiary:
    "border border-transparent bg-transparent text-brand-700 hover:bg-brand-50 active:bg-brand-100",
  accent:
    "border border-transparent bg-coral-500 text-white shadow-sm hover:bg-coral-600 active:bg-coral-700",
  danger:
    "border border-transparent bg-error text-white shadow-sm hover:bg-red-800 active:bg-red-900",
};

const sizes: Record<Size, string> = {
  sm: "min-h-11 px-4 text-xs",
  md: "min-h-11 px-5 text-sm",
  lg: "min-h-12 px-6 text-base",
};

export function buttonClass({
  variant = "primary",
  size = "md",
  fullWidth = false,
  className = "",
}: {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  className?: string;
} = {}) {
  return [
    "inline-flex items-center justify-center gap-2 rounded-xl font-bold transition-all active:scale-[0.98]",
    "focus-visible:outline-3 focus-visible:outline-brand-500 focus-visible:outline-offset-2",
    "disabled:cursor-not-allowed disabled:opacity-50",
    variants[variant],
    sizes[size],
    fullWidth ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");
}

export function Button({
  variant,
  size,
  fullWidth,
  className,
  children,
  ...props
}: ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  children: ReactNode;
}) {
  return (
    <button
      className={buttonClass({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </button>
  );
}

export function ButtonLink({
  variant,
  size,
  fullWidth,
  className,
  children,
  ...props
}: ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
  fullWidth?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      className={buttonClass({ variant, size, fullWidth, className })}
      {...props}
    >
      {children}
    </Link>
  );
}
