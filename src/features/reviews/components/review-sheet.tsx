"use client";

import { useEffect, useState } from "react";
import type { components } from "@/lib/api/schema";
import { Sheet } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/components/providers/session-provider";
import { formatReviewDeadline } from "@/lib/format";
import { useReviews } from "../api";
import { ReviewCard } from "./review-card";
import { ReviewForm } from "./review-form";

type ReviewOpportunity = components["schemas"]["ReviewOpportunity"];
type ReviewSlot = components["schemas"]["ReviewSlot"];
type SubjectType = NonNullable<ReviewSlot["subject"]>["type"];

const subjectLabels: Record<SubjectType, string> = {
  DINNER: "Dinner",
  HOST: "Host",
  MENU: "Menu",
  GUEST: "Guest",
};
const guestOrder: SubjectType[] = ["DINNER", "HOST", "MENU"];
const hostOrder: SubjectType[] = ["GUEST"];

export function ReviewSheet({
  open,
  onOpenChange,
  opportunity,
  mode,
  dinnerTitle,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  opportunity: ReviewOpportunity | null;
  mode: "guest" | "host";
  dinnerTitle: string;
}) {
  const slots = (opportunity?.slots ?? []).filter((slot) => slot.subject && (mode === "host" ? slot.reviewer?.role === "HOST" : slot.reviewer?.role === "GUEST"));
  const order = mode === "host" ? hostOrder : guestOrder;
  const ordered = order
    .map((type) => slots.find((slot) => slot.subject?.type === type))
    .filter((slot): slot is ReviewSlot => !!slot);
  const [activeId, setActiveId] = useState<string | null>(null);
  const active = ordered.find((slot) => slot.slotId === activeId) ?? ordered[0];
  const deadline = opportunity?.reviewWindow?.closesAt;

  return (
    <Sheet
      open={open}
      onOpenChange={onOpenChange}
      title={mode === "host" ? "Review guest" : "Write reviews"}
      footer={deadline ? <p className="type-footnote text-text-secondary">{formatReviewDeadline(deadline)}</p> : undefined}
    >
      <p className="type-subhead text-text-secondary">{dinnerTitle}</p>
      {ordered.length ? (
        <>
          <div role="tablist" aria-label="Review subjects" className="mt-4 flex flex-wrap gap-2">
            {ordered.map((slot) => {
              const type = slot.subject!.type;
              const activeTab = active?.slotId === slot.slotId;
              return (
                <button
                  key={slot.slotId ?? type}
                  type="button"
                  role="tab"
                  aria-selected={activeTab}
                  onClick={() => setActiveId(slot.slotId ?? null)}
                  className={`rounded-pill px-4 py-2 type-subhead font-medium ${activeTab ? "bg-surface-raised text-text shadow-[var(--shadow-1)] ring-1 ring-separator" : "bg-bg-subtle text-text"}`}
                >
                  {subjectLabels[type]}
                  {slot.status === "COMPLETED" ? " ✓" : ""}
                </button>
              );
            })}
          </div>
          <div className="mt-5">
            {active ? (
              <SubjectPanel
                key={active.slotId ?? active.subject?.id}
                bookingId={opportunity?.bookingId ?? ""}
                slot={active}
                mode={mode}
              />
            ) : null}
          </div>
        </>
      ) : (
        <p className="type-body text-text-secondary mt-4">No reviews are open for this dinner.</p>
      )}
    </Sheet>
  );
}

function SubjectPanel({ bookingId, slot, mode }: { bookingId: string; slot: ReviewSlot; mode: "guest" | "host" }) {
  const { session } = useSession();
  const subject = slot.subject!;
  const { data, isLoading } = useReviews(subject.type, subject.id, "PUBLISHED");
  const [editing, setEditing] = useState(false);
  const [now, setNow] = useState(0);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate the current time after mount to decide whether editing is still allowed
    setNow(Date.now());
  }, []);

  const reviews = data?.items ?? [];
  const mine = reviews.find((review) => review.bookingId === bookingId);
  const createdAt = mine?.createdAt ? new Date(mine.createdAt).getTime() : 0;
  const editable = !!mine && now > 0 && createdAt > 0 && now - createdAt <= 48 * 60 * 60 * 1000;
  const canReply = mode === "host" ? subject.type === "GUEST" : subject.type !== "GUEST" && (session?.user.roles.includes("HOST") ?? false);

  return (
    <div className="space-y-5">
      <p className="type-headline text-text">{subjectLabels[subject.type]} review</p>
      {isLoading ? (
        <div className="space-y-3"><Skeleton className="h-12" /><Skeleton className="h-24" /></div>
      ) : mine && !editing ? (
        <ReviewCard review={mine} editable={editable} onEdit={editable ? () => setEditing(true) : undefined} />
      ) : (
        <ReviewForm
          bookingId={bookingId}
          slot={slot}
          existingReview={editing ? mine : null}
          onDone={editing ? () => setEditing(false) : undefined}
        />
      )}

      {reviews.length ? (
        <div>
          <p className="type-footnote text-text-secondary mb-2">{subjectLabels[subject.type]} reviews</p>
          <div className="space-y-3">
            {reviews.filter((review) => review.id !== mine?.id).map((review) => (
              <ReviewCard key={review.id ?? review.createdAt} review={review} canReply={canReply} />
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
