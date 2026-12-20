"use client";

import { useMemo, useState } from "react";
import type { components } from "@/lib/api/schema";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/components/providers/session-provider";
import { useMyBookings } from "@/features/booking/api";
import { useHostBookings, useDinner } from "@/features/host/api";
import { useReviewOpportunities } from "@/features/reviews/api";
import { ReviewSheet } from "@/features/reviews/components/review-sheet";
import { formatDinnerDateTime, formatReviewDeadline } from "@/lib/format";

type ReviewOpportunity = components["schemas"]["ReviewOpportunity"];
type ReviewSlot = components["schemas"]["ReviewSlot"];
type Booking = components["schemas"]["BookingResponse"];
type Mode = "guest" | "host";

export default function ReviewsPage() {
  const { session } = useSession();
  const { data: opportunities, isLoading, error, refetch } = useReviewOpportunities();
  const { data: guestBookings } = useMyBookings();
  const { data: hostBookings } = useHostBookings();
  const [selected, setSelected] = useState<{ opportunity: ReviewOpportunity; mode: Mode } | null>(null);

  const bookings = useMemo(() => {
    const map = new Map<string, Booking>();
    for (const booking of [...(guestBookings ?? []), ...(hostBookings ?? [])]) {
      if (booking.id) map.set(booking.id, booking);
    }
    return map;
  }, [guestBookings, hostBookings]);
  const selectedBooking = selected ? bookings.get(selected.opportunity.bookingId ?? "") : undefined;
  const { data: selectedDinner } = useDinner(selectedBooking?.dinnerId);

  const groups = useMemo(() => {
    const isGuest = session?.user.roles.includes("GUEST") ?? true;
    const isHost = session?.user.roles.includes("HOST") ?? false;
    const result: { opportunity: ReviewOpportunity; mode: Mode; slots: ReviewSlot[] }[] = [];
    for (const opportunity of opportunities?.items ?? []) {
      const guestSlots = (opportunity.slots ?? []).filter((slot) => slot.reviewer?.role === "GUEST");
      const hostSlots = (opportunity.slots ?? []).filter((slot) => slot.reviewer?.role === "HOST");
      if (isGuest && guestSlots.length) result.push({ opportunity, mode: "guest", slots: guestSlots });
      if (isHost && hostSlots.length) result.push({ opportunity, mode: "host", slots: hostSlots });
    }
    return result;
  }, [opportunities, session]);

  return (
    <main className="container-content py-10">
      <h1 className="type-title-1 text-text">Reviews</h1>
      <p className="type-body text-text-secondary mt-3">Reviews you can write appear here after a dinner is completed.</p>

      <div className="mt-8 max-w-3xl">
        {isLoading ? (
          <div className="space-y-4">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-[var(--r-xl)]" />)}</div>
        ) : error ? (
          <Alert variant="danger" title="Couldn't load reviews" description="Try again." />
        ) : groups.length === 0 ? (
          <div className="rounded-[var(--r-xl)] bg-bg-subtle px-6 py-10">
            <p className="type-headline text-text">Nothing to review right now</p>
            <p className="type-body text-text-secondary mt-2">After a dinner ends, you can review the dinner, host, and menu — or your guest as a host.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {groups.map(({ opportunity, mode, slots }) => (
              <OpportunityCard
                key={`${opportunity.bookingId}-${mode}`}
                opportunity={opportunity}
                mode={mode}
                slots={slots}
                booking={bookings.get(opportunity.bookingId ?? "")}
                onOpen={() => setSelected({ opportunity, mode })}
              />
            ))}
          </div>
        )}
        {error ? <div className="mt-4"><Button variant="secondary" onClick={() => void refetch()}>Try again</Button></div> : null}
      </div>

      <ReviewSheet
        open={!!selected}
        onOpenChange={(open) => { if (!open) setSelected(null); }}
        opportunity={selected?.opportunity ?? null}
        mode={selected?.mode ?? "guest"}
        dinnerTitle={selectedDinner?.title ?? "Dinner"}
      />
    </main>
  );
}

function OpportunityCard({
  opportunity,
  mode,
  slots,
  booking,
  onOpen,
}: {
  opportunity: ReviewOpportunity;
  mode: Mode;
  slots: ReviewSlot[];
  booking?: Booking;
  onOpen: () => void;
}) {
  const { data: dinner } = useDinner(booking?.dinnerId);
  const openCount = slots.filter((slot) => slot.status === "OPEN").length;
  const deadline = opportunity.reviewWindow?.closesAt;
  const title = dinner?.title ?? "Dinner";

  return (
    <section className="rounded-[var(--r-xl)] border border-separator bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="type-footnote text-text-secondary">{mode === "host" ? "Host review" : "Guest review"}</p>
          <h2 className="type-headline text-text mt-1">{title}</h2>
          <p className="type-subhead text-text-secondary mt-1">
            {booking?.dinnerTiming?.startAt && booking.dinnerTiming.timeZone
              ? formatDinnerDateTime(booking.dinnerTiming.startAt, booking.dinnerTiming.timeZone)
              : "Completed dinner"}
          </p>
          {deadline ? <p className="type-footnote text-text-secondary mt-2">{formatReviewDeadline(deadline)}</p> : null}
        </div>
        <Button variant="secondary" onClick={onOpen}>
          {openCount ? (mode === "host" ? "Review guest" : "Write reviews") : "View reviews"}
        </Button>
      </div>
      {slots.length ? (
        <div className="mt-4 flex flex-wrap gap-2">
          {slots.map((slot) => (
            <span key={slot.slotId ?? slot.subject?.id} className="rounded-pill bg-bg-subtle px-3 py-1 type-footnote text-text-secondary">
              {subjectLabel(slot.subject?.type)} · {slot.status === "COMPLETED" ? "Submitted" : slot.status === "EXPIRED" ? "Expired" : "Open"}
            </span>
          ))}
        </div>
      ) : null}
    </section>
  );
}

function subjectLabel(type?: components["schemas"]["ReviewSubjectType"]) {
  switch (type) {
    case "DINNER": return "Dinner";
    case "HOST": return "Host";
    case "MENU": return "Menu";
    case "GUEST": return "Guest";
    default: return "Review";
  }
}
