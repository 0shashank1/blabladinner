import type { ButtonHTMLAttributes, ReactNode } from "react";

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
  icon?: ReactNode;
};

export function Chip({ selected, icon, className = "", children, ...props }: Props) {
  return (
    <button
      type="button"
      className={[
        "inline-flex min-h-11 items-center gap-2 rounded-pill border px-4 text-[0.9375rem] transition-colors duration-[var(--dur-fast)]",
        selected
          ? "border-text bg-text text-bg"
          : "border-separator bg-surface text-text hover:bg-bg-subtle",
        className,
      ].join(" ")}
      aria-pressed={selected}
      {...props}
    >
      {icon}
      <span>{children}</span>
    </button>
  );
}
