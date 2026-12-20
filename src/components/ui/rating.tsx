"use client";

import { Star } from "lucide-react";

type Props = {
  value: number;
  onChange?: (value: number) => void;
  max?: number;
  label?: string;
  readOnly?: boolean;
};

const labels = ["Poor", "Fair", "Good", "Very good", "Excellent"];

export function Rating({ value, onChange, max = 5, label = "Rating", readOnly = false }: Props) {
  return (
    <div role={readOnly ? "img" : "radiogroup"} aria-label={label} className="inline-flex items-center gap-1">
      {Array.from({ length: max }, (_, i) => {
        const v = i + 1;
        const filled = v <= value;
        if (readOnly) {
          return <Star key={v} className="size-5 text-text" strokeWidth={1.5} fill={filled ? "currentColor" : "none"} aria-hidden />;
        }
        return (
          <button
            key={v}
            type="button"
            role="radio"
            aria-checked={value === v}
            aria-label={`${v} out of ${max}: ${labels[i] ?? v}`}
            onClick={() => onChange?.(v)}
            className="inline-flex size-11 items-center justify-center rounded-full hover:bg-bg-subtle"
          >
            <Star className="size-5 text-text" strokeWidth={1.5} fill={filled ? "currentColor" : "none"} aria-hidden />
          </button>
        );
      })}
    </div>
  );
}
