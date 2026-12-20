"use client";

import Link from "next/link";
import { useSession } from "@/components/providers/session-provider";
import { RatingSummary } from "@/components/patterns/rating-summary";
import { ReviewList } from "@/features/reviews/components/review-list";
import { useRatingSummary } from "@/features/reviews/api";
import { GuestProfileSection, HostProfileSection } from "@/features/account/components/profile-forms";

export default function AccountPage() {
  const { session } = useSession();
  const { data: guestRating } = useRatingSummary("GUEST", session?.user.id);
  const isHost = !!session?.user.roles.includes("HOST");

  return (
    <main className="container-content py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-title-1 text-text">Account</h1>
          <p className="type-body text-text-secondary mt-3">Manage your profile and preferences.</p>
        </div>
        <Link href="/account/security" className="type-subhead text-link hover:underline">
          Security
        </Link>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-10">
          <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
            <h2 className="type-title-3 text-text">Guest profile</h2>
            <p className="type-subhead text-text-secondary mt-2">What hosts see before you book.</p>
            <div className="mt-6"><GuestProfileSection /></div>
          </section>

          {isHost ? (
            <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
              <h2 className="type-title-3 text-text">Host profile</h2>
              <p className="type-subhead text-text-secondary mt-2">What guests see on your public profile.</p>
              <div className="mt-6"><HostProfileSection /></div>
            </section>
          ) : null}

          {session?.user.id ? (
            <ReviewList subjectType="GUEST" subjectId={session.user.id} title="Reviews from hosts" canReply />
          ) : null}
        </div>

        <aside className="space-y-6">
          <div className="rounded-[var(--r-xl)] border border-separator bg-surface p-6">
            <div className="type-footnote text-text-secondary">Email</div>
            <div className="type-body text-text mt-1 break-words">{session?.user.email}</div>
            <div className="type-footnote text-text-secondary mt-5">Roles</div>
            <div className="type-body text-text mt-1">{session?.user.roles.join(", ")}</div>
            {guestRating ? (
              <div className="mt-6 border-t border-separator pt-6">
                <p className="type-footnote text-text-secondary">Your guest rating</p>
                <div className="mt-2"><RatingSummary summary={guestRating} label="Guest rating" detailed /></div>
              </div>
            ) : null}
          </div>
          <p className="type-footnote text-text-secondary">
            Profiles use a locality-level home base. Exact addresses stay private until a booking is confirmed.
          </p>
        </aside>
      </div>
    </main>
  );
}
