"use client";

type Option<T extends string> = { value: T; label: string };

export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  ariaLabel,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
}) {
  return (
    <div role="radiogroup" aria-label={ariaLabel} className="inline-flex rounded-pill bg-bg-subtle p-1 gap-1">
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            role="radio"
            aria-checked={selected}
            type="button"
            onClick={() => onChange(option.value)}
            className={[
              "min-h-9 rounded-pill px-4 text-[0.9375rem] font-medium transition-all duration-[var(--dur-fast)]",
              selected ? "bg-surface-raised text-text shadow-[var(--shadow-1)] ring-1 ring-separator" : "text-text-secondary hover:text-text",
            ].join(" ")}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
