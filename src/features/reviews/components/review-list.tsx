"use client";

import type { components } from "@/lib/api/schema";
import { RatingSummary } from "@/components/patterns/rating-summary";
import { Skeleton } from "@/components/ui/skeleton";
import { useRatingSummary, useReviews } from "../api";
import { ReviewCard } from "./review-card";

type SubjectType = components["schemas"]["ReviewSubjectType"];

export function ReviewList({
  subjectType,
  subjectId,
  title = "Reviews",
  canReply = false,
  limit,
}: {
  subjectType: SubjectType;
  subjectId: string;
  title?: string;
  canReply?: boolean;
  limit?: number;
}) {
  const { data, isLoading } = useReviews(subjectType, subjectId, "PUBLISHED");
  const { data: summary } = useRatingSummary(subjectType, subjectId);
  const reviews = (data?.items ?? []).slice(0, limit);

  return (
    <section className="py-8 border-t border-separator">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h2 className="type-title-3 text-text">{title}</h2>
        {summary ? <RatingSummary summary={summary} label={`${title} rating`} detailed /> : null}
      </div>
      <div className="mt-5 space-y-3">
        {isLoading ? (
          <div className="space-y-3"><Skeleton className="h-24 rounded-[var(--r-lg)]" /><Skeleton className="h-24 rounded-[var(--r-lg)]" /></div>
        ) : reviews.length ? (
          reviews.map((review) => <ReviewCard key={review.id ?? review.createdAt} review={review} canReply={canReply} />)
        ) : (
          <p className="type-body text-text-secondary">No reviews yet.</p>
        )}
      </div>
    </section>
  );
}
