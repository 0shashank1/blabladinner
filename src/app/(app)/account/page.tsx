"use client";

import { useSession } from "@/components/providers/session-provider";
import { RatingSummary } from "@/components/patterns/rating-summary";
import { ReviewList } from "@/features/reviews/components/review-list";
import { useRatingSummary } from "@/features/reviews/api";

export default function AccountPage() {
  const { session } = useSession();
  const { data: guestRating } = useRatingSummary("GUEST", session?.user.id);
  return (
    <main className="container-content py-10">
      <h1 className="type-title-1 text-text">Account</h1>
      <p className="type-body text-text-secondary mt-3">Manage your profile and preferences.</p>
      <div className="mt-8 rounded-[var(--r-xl)] border border-separator bg-surface p-6 max-w-2xl">
        <div className="type-footnote text-text-secondary">Email</div>
        <div className="type-body text-text mt-1">{session?.user.email}</div>
        <div className="type-footnote text-text-secondary mt-5">Roles</div>
        <div className="type-body text-text mt-1">{session?.user.roles.join(", ")}</div>
        {guestRating ? (
          <div className="mt-6 border-t border-separator pt-6">
            <p className="type-footnote text-text-secondary">Your guest rating</p>
            <div className="mt-2"><RatingSummary summary={guestRating} label="Guest rating" detailed /></div>
          </div>
        ) : null}
      </div>
      {session?.user.id ? (
        <div className="max-w-2xl">
          <ReviewList subjectType="GUEST" subjectId={session.user.id} title="Reviews from hosts" canReply />
        </div>
      ) : null}
    </main>
  );
}
