"use client";

import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  icon: ReactNode;
  variant?: "ghost" | "secondary";
};

export const IconButton = forwardRef<HTMLButtonElement, Props>(function IconButton(
  { label, icon, variant = "ghost", className = "", ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      type={props.type ?? "button"}
      aria-label={label}
      className={[
        "inline-flex size-11 items-center justify-center rounded-full transition duration-[var(--dur-press)] active:scale-[0.98] disabled:opacity-45",
        variant === "ghost" ? "text-text hover:bg-bg-subtle" : "bg-bg-subtle text-text hover:bg-[color-mix(in_srgb,var(--text)_8%,var(--bg-subtle))]",
        className,
      ].join(" ")}
      {...props}
    >
      {icon}
      <span className="sr-only">{label}</span>
    </button>
  );
});
