"use client";

import type { TextareaHTMLAttributes } from "react";

export function Textarea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={`min-h-[120px] w-full rounded-[var(--r-md)] bg-bg-subtle px-4 py-3 type-body text-text placeholder:text-text-secondary outline-none border border-transparent focus:border-[color-mix(in_srgb,var(--link)_35%,var(--separator))] focus:bg-surface-raised ${props.className ?? ""}`}
    />
  );
}
