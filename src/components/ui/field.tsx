import type { InputHTMLAttributes, ReactNode } from "react";

type Props = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
  trailing?: ReactNode;
};

export function Field({ label, hint, error, trailing, id, className = "", ...props }: Props) {
  const inputId = id ?? props.name;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={inputId} className="type-subhead font-medium text-text">
        {label}
      </label>
      <div className="relative">
        <input
          id={inputId}
          aria-describedby={describedBy}
          aria-invalid={!!error}
          className={[
            "min-h-12 w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3 text-[1rem] leading-6 text-text placeholder:text-text-tertiary border border-transparent transition duration-[var(--dur-fast)]",
            "focus:border-[color-mix(in_srgb,var(--link)_35%,var(--separator))] focus:bg-surface-raised",
            error ? "border-[color-mix(in_srgb,var(--danger)_40%,transparent)] bg-[color-mix(in_srgb,var(--danger)_4%,var(--bg-subtle))]" : "",
            trailing ? "pr-12" : "",
            className,
          ].join(" ")}
          {...props}
        />
        {trailing ? <div className="absolute right-3 top-1/2 -translate-y-1/2 text-text-secondary">{trailing}</div> : null}
      </div>
      {hint && !error ? <p id={hintId} className="type-footnote text-text-secondary">{hint}</p> : null}
      {error ? <p id={errorId} className="type-footnote text-danger" role="status">{error}</p> : null}
    </div>
  );
}
