import { Rating } from "@/components/ui/rating";

export type RatingSummaryLike = {
  average?: number;
  count?: number;
  distribution?: Record<string, number | undefined> | null;
} | null | undefined;

export function RatingSummary({
  summary,
  label = "Rating",
  detailed = false,
}: {
  summary: RatingSummaryLike;
  label?: string;
  detailed?: boolean;
}) {
  const average = summary?.average ?? 0;
  const count = summary?.count ?? 0;

  return (
    <div className="inline-flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Rating value={average} readOnly label={label} size="sm" />
        <span className="type-subhead text-text">
          {average.toFixed(1)} <span className="text-text-secondary">· {count === 1 ? "1 review" : `${count} reviews`}</span>
        </span>
      </div>
      {detailed && summary?.distribution ? (
        <div className="space-y-1">
          {[5, 4, 3, 2, 1].map((star) => {
            const total = count || 1;
            const value = summary.distribution?.[String(star)] ?? 0;
            return (
              <div key={star} className="flex items-center gap-2">
                <span className="type-footnote text-text-secondary w-3">{star}</span>
                <div className="h-1.5 w-24 rounded-pill bg-bg-subtle">
                  <div className="h-1.5 rounded-pill bg-text" style={{ width: `${Math.round((value / total) * 100)}%` }} />
                </div>
                <span className="type-footnote text-text-secondary">{value}</span>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
