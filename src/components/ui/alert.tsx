import type { ReactNode } from "react";

const styles = {
  info: "bg-[color-mix(in_srgb,var(--info)_10%,var(--surface))] border-[color-mix(in_srgb,var(--info)_20%,transparent)] text-text",
  success: "bg-[color-mix(in_srgb,var(--success)_10%,var(--surface))] border-[color-mix(in_srgb,var(--success)_20%,transparent)] text-text",
  warning: "bg-[color-mix(in_srgb,var(--warning)_12%,var(--surface))] border-[color-mix(in_srgb,var(--warning)_22%,transparent)] text-text",
  danger: "bg-[color-mix(in_srgb,var(--danger)_10%,var(--surface))] border-[color-mix(in_srgb,var(--danger)_22%,transparent)] text-text",
} as const;

export function Alert({ variant = "info", title, description, children }: { variant?: keyof typeof styles; title?: string; description?: string; children?: ReactNode }) {
  return (
    <div role={variant === "danger" ? "alert" : "status"} className={`rounded-[var(--r-lg)] border px-4 py-4 ${styles[variant]}`}>
      {title ? <p className="type-subhead font-semibold text-text">{title}</p> : null}
      {description ? <p className="type-subhead text-text-secondary mt-1">{description}</p> : null}
      {children}
    </div>
  );
}
