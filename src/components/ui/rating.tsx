"use client";

import type { KeyboardEvent } from "react";
import { Star } from "lucide-react";

type Props = {
  value: number;
  onChange?: (value: number) => void;
  max?: number;
  label?: string;
  readOnly?: boolean;
  showValueLabel?: boolean;
  size?: "sm" | "md";
};

const labels = ["Poor", "Fair", "Good", "Very good", "Excellent"];

function labelFor(value: number) {
  return labels[value - 1] ?? `${value} stars`;
}

export function Rating({ value, onChange, max = 5, label = "Rating", readOnly = false, showValueLabel = false, size = "md" }: Props) {
  const starSize = size === "sm" ? "size-4" : "size-5";
  const buttonSize = size === "sm" ? "size-9" : "size-11";

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (readOnly || !onChange) return;
    const keys = ["ArrowRight", "ArrowUp", "ArrowLeft", "ArrowDown", "Home", "End"];
    if (!keys.includes(event.key)) return;
    event.preventDefault();
    const radios = Array.from(event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
    if (!radios.length) return;
    const current = radios.findIndex((radio) => radio.getAttribute("aria-checked") === "true");
    let next = current < 0 ? 0 : current;
    if (event.key === "ArrowRight" || event.key === "ArrowUp") next = Math.min(max - 1, next + 1);
    if (event.key === "ArrowLeft" || event.key === "ArrowDown") next = Math.max(0, next - 1);
    if (event.key === "Home") next = 0;
    if (event.key === "End") next = max - 1;
    const rating = next + 1;
    onChange(rating);
    radios[next]?.focus();
  }

  return (
    <div className="inline-flex items-center gap-2">
      <div
        role={readOnly ? "img" : "radiogroup"}
        aria-label={readOnly ? `${label}: ${value} out of ${max}` : label}
        onKeyDown={handleKeyDown}
        className="inline-flex items-center gap-1"
      >
        {Array.from({ length: max }, (_, i) => {
          const v = i + 1;
          const filled = v <= value;
          if (readOnly) {
            return <Star key={v} className={`${starSize} text-text`} strokeWidth={1.5} fill={filled ? "currentColor" : "none"} aria-hidden />;
          }
          return (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={value === v}
              aria-label={`${v} out of ${max}: ${labelFor(v)}`}
              tabIndex={value === v || (value === 0 && v === 1) ? 0 : -1}
              onClick={() => onChange?.(v)}
              className={`inline-flex ${buttonSize} items-center justify-center rounded-full hover:bg-bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent`}
            >
              <Star className={`${starSize} text-text`} strokeWidth={1.5} fill={filled ? "currentColor" : "none"} aria-hidden />
            </button>
          );
        })}
      </div>
      {showValueLabel ? <span className="type-subhead text-text-secondary">{value > 0 ? labelFor(value) : "Not rated"}</span> : null}
    </div>
  );
}
