"use client";

import Link from "next/link";
import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type Variant = "primary" | "secondary" | "tertiary" | "danger";
type Size = "sm" | "md" | "lg";

const variants: Record<Variant, string> = {
  primary:
    "bg-accent text-white hover:bg-accent-pressed shadow-[var(--shadow-1)]",
  secondary: "bg-bg-subtle text-text hover:bg-[color-mix(in_srgb,var(--text)_8%,var(--bg-subtle))]",
  tertiary: "bg-transparent text-link hover:bg-[color-mix(in_srgb,var(--link)_8%,transparent)] px-0",
  danger: "bg-danger text-white hover:opacity-90",
};

const sizes: Record<Size, string> = {
  sm: "h-9 px-4 text-[0.9375rem] gap-2",
  md: "h-11 px-5 text-[1.0625rem] gap-2",
  lg: "h-12 px-6 text-[1.0625rem] gap-2.5",
};

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  href?: string;
  loading?: boolean;
  icon?: ReactNode;
};

export const Button = forwardRef<HTMLButtonElement, Props>(function Button(
  { variant = "primary", size = "md", href, loading, icon, className = "", children, disabled, type, ...props },
  ref,
) {
  const classes = [
    "inline-flex items-center justify-center rounded-pill font-semibold tracking-[-0.01em] transition-[transform,background-color,opacity,color] duration-[var(--dur-press)] ease-[var(--ease-ios)] active:scale-[0.98] disabled:opacity-45 disabled:pointer-events-none select-none whitespace-nowrap",
    variants[variant],
    variant === "tertiary" ? "h-auto py-2 min-h-11" : sizes[size],
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = (
    <>
      {loading ? <span aria-hidden className="inline-block size-4 rounded-full border-2 border-current/30 border-t-current animate-spin" /> : icon}
      {children}
    </>
  );

  if (href && !disabled && !loading) {
    return (
      <Link href={href} className={classes}>
        {content}
      </Link>
    );
  }

  return (
    <button ref={ref} type={type ?? "button"} className={classes} disabled={disabled || loading} {...props}>
      {content}
    </button>
  );
});
