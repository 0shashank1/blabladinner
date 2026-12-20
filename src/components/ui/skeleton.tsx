export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden className={`animate-pulse rounded-[var(--r-md)] bg-[color-mix(in_srgb,var(--text)_8%,var(--bg-subtle))] ${className}`} />;
}
