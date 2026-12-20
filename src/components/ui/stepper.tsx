"use client";

import { Minus, Plus } from "lucide-react";

export function Stepper({
  value,
  min,
  max,
  onChange,
  label,
}: {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
}) {
  return (
    <div className="inline-flex items-center gap-3">
      <button
        type="button"
        aria-label={`Decrease ${label}`}
        disabled={value <= min}
        onClick={() => onChange(Math.max(min, value - 1))}
        className="inline-flex size-11 items-center justify-center rounded-full border border-separator bg-surface text-text transition active:scale-[0.98] disabled:opacity-40"
      >
        <Minus className="size-4" strokeWidth={1.5} />
      </button>
      <span className="type-headline tabular-nums min-w-6 text-center" aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        aria-label={`Increase ${label}`}
        disabled={value >= max}
        onClick={() => onChange(Math.min(max, value + 1))}
        className="inline-flex size-11 items-center justify-center rounded-full border border-separator bg-surface text-text transition active:scale-[0.98] disabled:opacity-40"
      >
        <Plus className="size-4" strokeWidth={1.5} />
      </button>
    </div>
  );
}
