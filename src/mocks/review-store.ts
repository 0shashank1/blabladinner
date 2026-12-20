import type { components } from "@/lib/api/schema";
import { listBookings, MOCK_COMPLETED_BOOKING_ID, MOCK_CURRENT_GUEST_ID, MOCK_HOST_FLOW_BOOKING_ID, MOCK_HOST_ID, MOCK_OTHER_GUEST_ID } from "./booking-store";
import { getDinner } from "./host-store";
import { getMockDinner } from "./fixtures/dinner-details";

export type ReviewOpportunity = components["schemas"]["ReviewOpportunity"];
export type ReviewSlot = components["schemas"]["ReviewSlot"];
export type Review = components["schemas"]["ReviewResponse"];
export type RatingSummary = components["schemas"]["RatingSummaryResponse"];
export type SubmitReviewRequest = components["schemas"]["SubmitReviewRequest"];
export type EditReviewRequest = components["schemas"]["EditReviewRequest"];
export type ReportReviewRequest = components["schemas"]["ReportReviewRequest"];
export type ReviewSubjectType = components["schemas"]["ReviewSubjectType"];

const g = globalThis as unknown as { __bbdReviews?: Map<string, Review> };
const store = g.__bbdReviews ?? new Map<string, Review>();
g.__bbdReviews = store;

export const MOCK_GUEST_ID = MOCK_CURRENT_GUEST_ID;
export { MOCK_HOST_ID, MOCK_OTHER_GUEST_ID };

export const REVIEW_IDS = {
  dinnerEditable: "88888888-8888-4888-8888-888888888881",
  hostReply: "88888888-8888-4888-8888-888888888882",
  menu: "88888888-8888-4888-8888-888888888883",
  guest: "88888888-8888-4888-8888-888888888884",
} as const;

function nowIso() {
  return new Date().toISOString();
}

function hoursAgo(hours: number) {
  return new Date(Date.now() - hours * 60 * 60 * 1000).toISOString();
}



function seedReviews() {
  if (store.size > 0) return;

  store.set(REVIEW_IDS.dinnerEditable, {
    id: REVIEW_IDS.dinnerEditable,
    bookingId: MOCK_COMPLETED_BOOKING_ID,
    subject: { type: "DINNER", id: "11111111-1111-4111-8111-111111111111" },
    overall: 5,
    criteria: [{ criterion: "FOOD", score: 5 }, { criterion: "AMBIENCE", score: 4 }],
    title: "Warm and memorable",
    body: "The meal felt thoughtful and the conversation was easy.",
    status: "PUBLISHED",
    version: 1,
    reply: null,
    createdAt: hoursAgo(2),
  });

  store.set(REVIEW_IDS.hostReply, {
    id: REVIEW_IDS.hostReply,
    bookingId: MOCK_COMPLETED_BOOKING_ID,
    subject: { type: "HOST", id: MOCK_HOST_ID },
    overall: 4,
    criteria: [{ criterion: "HOSPITALITY", score: 5 }, { criterion: "COMMUNICATION", score: 4 }],
    title: "Kind host",
    body: "The host made everyone feel welcome.",
    status: "PUBLISHED",
    version: 1,
    reply: { body: "Thank you for joining and for the kind words.", repliedAt: hoursAgo(1) },
    createdAt: hoursAgo(30),
  });

  store.set(REVIEW_IDS.menu, {
    id: REVIEW_IDS.menu,
    bookingId: "66666666-6666-4666-8666-666666666666",
    subject: { type: "MENU", id: "menu-1111" },
    overall: 5,
    criteria: [{ criterion: "TASTE", score: 5 }, { criterion: "VARIETY", score: 4 }],
    title: "Great flavors",
    body: "Every course was balanced and satisfying.",
    status: "PUBLISHED",
    version: 1,
    reply: null,
    createdAt: hoursAgo(72),
  });

  store.set(REVIEW_IDS.guest, {
    id: REVIEW_IDS.guest,
    bookingId: "66666666-6666-4666-8666-666666666666",
    subject: { type: "GUEST", id: MOCK_OTHER_GUEST_ID },
    overall: 5,
    criteria: [{ criterion: "RESPECT", score: 5 }, { criterion: "PUNCTUALITY", score: 5 }],
    title: "Lovely guest",
    body: "The guest was respectful and on time.",
    status: "PUBLISHED",
    version: 1,
    reply: null,
    createdAt: hoursAgo(20),
  });
}

seedReviews();

export function listReviews(subjectType?: string | null, subjectId?: string | null, status?: string | null): Review[] {
  return Array.from(store.values())
    .filter((review) => !subjectType || review.subject?.type === subjectType)
    .filter((review) => !subjectId || review.subject?.id === subjectId)
    .filter((review) => !status || review.status === status)
    .sort((a, b) => (b.createdAt ?? "").localeCompare(a.createdAt ?? ""));
}

export function getReview(id: string) {
  return store.get(id) ?? null;
}

export function saveReview(review: Review) {
  if (review.id) store.set(review.id, review);
  return review;
}

export function submitReview(body: SubmitReviewRequest, reviewerUserId = MOCK_GUEST_ID): Review | { error: { code: string; title: string; status: number } } {
  const existing = Array.from(store.values()).find(
    (review) => review.bookingId === body.bookingId && review.subject?.type === body.subject.type && review.subject?.id === body.subject.id,
  );
  if (existing) {
    return { error: { code: "REVIEW_ALREADY_SUBMITTED", title: "You already submitted a review for this slot.", status: 409 } };
  }

  const review: Review = {
    id: crypto.randomUUID(),
    bookingId: body.bookingId,
    subject: body.subject,
    overall: body.overall,
    criteria: body.criteria ?? [],
    title: body.title ?? null,
    body: body.body,
    status: "PUBLISHED",
    version: 1,
    reply: null,
    createdAt: nowIso(),
  };
  // Keep a lightweight reviewer marker for opportunity matching.
  (review as Review & { reviewerUserId?: string }).reviewerUserId = reviewerUserId;
  saveReview(review);
  return review;
}

export function editReview(id: string, body: EditReviewRequest): Review | null {
  const existing = store.get(id);
  if (!existing) return null;
  const updated: Review = {
    ...existing,
    overall: body.overall,
    criteria: body.criteria ?? [],
    title: body.title ?? null,
    body: body.body,
    version: (existing.version ?? 1) + 1,
  };
  store.set(id, updated);
  return updated;
}

export function addReply(id: string, body: string): Review | null {
  const existing = store.get(id);
  if (!existing) return null;
  const updated: Review = {
    ...existing,
    reply: { body, repliedAt: nowIso() },
    version: (existing.version ?? 1) + 1,
  };
  store.set(id, updated);
  return updated;
}

export function reportReview(id: string, reason: string) {
  void reason;
  const existing = store.get(id);
  if (!existing) return null;
  // Mock: record as reported by keeping review; real system would create moderation case.
  return { reviewId: id, reported: true };
}

export function hideReview(id: string, reason?: string): components["schemas"]["AdminReviewStatusResponse"] | null {
  void reason;
  const existing = store.get(id);
  if (!existing) return null;
  const updated: Review = { ...existing, status: "HIDDEN", version: (existing.version ?? 1) + 1 };
  store.set(id, updated);
  return { id, status: "HIDDEN" };
}

export function restoreReview(id: string): components["schemas"]["AdminReviewStatusResponse"] | null {
  const existing = store.get(id);
  if (!existing) return null;
  const updated: Review = { ...existing, status: "PUBLISHED", version: (existing.version ?? 1) + 1 };
  store.set(id, updated);
  return { id, status: "PUBLISHED" };
}

export function ratingSummary(subjectType: ReviewSubjectType, subjectId: string): RatingSummary {
  const published = listReviews(subjectType, subjectId, "PUBLISHED");
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as Record<1 | 2 | 3 | 4 | 5, number>;
  let total = 0;
  for (const review of published) {
    const score = Math.max(1, Math.min(5, Math.round(review.overall ?? 0))) as 1 | 2 | 3 | 4 | 5;
    distribution[score] += 1;
    total += score;
  }
  const count = published.length;
  return {
    subject: { type: subjectType, id: subjectId },
    count,
    average: count === 0 ? 0 : Number((total / count).toFixed(2)),
    distribution,
  };
}

function resolveMenuIdForBooking(dinnerId: string | undefined) {
  if (!dinnerId) return undefined;
  return getDinner(dinnerId)?.menuId ?? getMockDinner(dinnerId)?.menuId ?? undefined;
}

function slotStatus(bookingId: string, subjectType: ReviewSubjectType, subjectId: string, reviewerUserId: string, closesAt: string): Pick<ReviewSlot, "status" | "reviewId"> {
  const review = Array.from(store.values()).find((r) => {
    if (r.bookingId !== bookingId) return false;
    if (r.subject?.type !== subjectType || r.subject?.id !== subjectId) return false;
    const marker = (r as Review & { reviewerUserId?: string }).reviewerUserId;
    if (marker) return marker === reviewerUserId;
    // Seeded reviews: dinner/host/menu from completed guest booking belong to current guest; guest review belongs to current guest as host reviewer.
    if (reviewerUserId === MOCK_CURRENT_GUEST_ID && bookingId === MOCK_COMPLETED_BOOKING_ID) return subjectType !== "GUEST";
    if (reviewerUserId === MOCK_CURRENT_GUEST_ID && bookingId === MOCK_HOST_FLOW_BOOKING_ID) return subjectType === "GUEST";
    return false;
  });
  if (review?.id) return { status: "COMPLETED", reviewId: review.id };
  if (new Date(closesAt).getTime() < Date.now()) return { status: "EXPIRED", reviewId: null };
  return { status: "OPEN", reviewId: null };
}

function makeSlot(params: { bookingId: string; slotId: string; reviewerUserId: string; reviewerRole: "GUEST" | "HOST"; subjectType: ReviewSubjectType; subjectId: string; closesAt: string }): ReviewSlot {
  const status = slotStatus(params.bookingId, params.subjectType, params.subjectId, params.reviewerUserId, params.closesAt);
  return {
    slotId: params.slotId,
    reviewer: { userId: params.reviewerUserId, role: params.reviewerRole },
    subject: { type: params.subjectType, id: params.subjectId },
    ...status,
  };
}

export function listMyReviewOpportunities(reviewerUserId = MOCK_CURRENT_GUEST_ID): ReviewOpportunity[] {
  const completed = listBookings().filter((booking) => booking.status === "COMPLETED");
  const opportunities: ReviewOpportunity[] = [];

  for (const booking of completed) {
    if (!booking.id) continue;
    const opensAt = booking.dinnerTiming?.startAt ?? hoursAgo(24);
    const closesAt = new Date(new Date(opensAt).getTime() + 48 * 60 * 60 * 1000).toISOString();
    const slots: ReviewSlot[] = [];

    const isGuestReviewer = booking.guestId === reviewerUserId;
    const isHostReviewer = booking.hostId === reviewerUserId || booking.hostId === MOCK_HOST_ID && reviewerUserId === MOCK_CURRENT_GUEST_ID && booking.guestId !== reviewerUserId && booking.id === MOCK_HOST_FLOW_BOOKING_ID;

    if (isGuestReviewer) {
      if (booking.dinnerId) slots.push(makeSlot({ bookingId: booking.id, slotId: `${booking.id}-guest-dinner`, reviewerUserId, reviewerRole: "GUEST", subjectType: "DINNER", subjectId: booking.dinnerId, closesAt }));
      if (booking.hostId) slots.push(makeSlot({ bookingId: booking.id, slotId: `${booking.id}-guest-host`, reviewerUserId, reviewerRole: "GUEST", subjectType: "HOST", subjectId: booking.hostId, closesAt }));
      const menuId = resolveMenuIdForBooking(booking.dinnerId);
      if (menuId) slots.push(makeSlot({ bookingId: booking.id, slotId: `${booking.id}-guest-menu`, reviewerUserId, reviewerRole: "GUEST", subjectType: "MENU", subjectId: menuId, closesAt }));
    }

    // Host flow: current mock user acts as host reviewer only for the dedicated seeded booking.
    if (booking.id === MOCK_HOST_FLOW_BOOKING_ID && booking.hostId === reviewerUserId && booking.guestId) {
      slots.push(makeSlot({ bookingId: booking.id, slotId: `${booking.id}-host-guest`, reviewerUserId, reviewerRole: "HOST", subjectType: "GUEST", subjectId: booking.guestId, closesAt }));
    } else if (isHostReviewer && booking.id !== MOCK_HOST_FLOW_BOOKING_ID && booking.hostId === reviewerUserId && booking.guestId) {
      slots.push(makeSlot({ bookingId: booking.id, slotId: `${booking.id}-host-guest`, reviewerUserId, reviewerRole: "HOST", subjectType: "GUEST", subjectId: booking.guestId, closesAt }));
    }

    if (slots.length > 0) {
      opportunities.push({ bookingId: booking.id, reviewWindow: { opensAt, closesAt }, slots });
    }
  }

  // Ensure host-flow opportunity is visible for current mock user when they are the host in seeded booking.
  const hasHostFlow = opportunities.some((o) => o.bookingId === MOCK_HOST_FLOW_BOOKING_ID);
  if (!hasHostFlow) {
    const hostFlow = completed.find((b) => b.id === MOCK_HOST_FLOW_BOOKING_ID);
    if (hostFlow?.id && hostFlow.hostId === reviewerUserId && hostFlow.guestId) {
      const opensAt = hostFlow.dinnerTiming?.startAt ?? hoursAgo(24);
      const closesAt = new Date(new Date(opensAt).getTime() + 48 * 60 * 60 * 1000).toISOString();
      opportunities.push({
        bookingId: hostFlow.id,
        reviewWindow: { opensAt, closesAt },
        slots: [makeSlot({ bookingId: hostFlow.id, slotId: `${hostFlow.id}-host-guest`, reviewerUserId, reviewerRole: "HOST", subjectType: "GUEST", subjectId: hostFlow.guestId, closesAt })],
      });
    }
  }

  return opportunities.sort((a, b) => (b.reviewWindow?.opensAt ?? "").localeCompare(a.reviewWindow?.opensAt ?? ""));
}

export function getReviewWindowState(opensAt?: string, closesAt?: string) {
  const now = Date.now();
  const opens = opensAt ? new Date(opensAt).getTime() : 0;
  const closes = closesAt ? new Date(closesAt).getTime() : 0;
  if (now < opens) return "NOT_OPEN";
  if (now > closes) return "CLOSED";
  return "OPEN";
}

export function isEditableByAuthor(review: Review, reviewerUserId = MOCK_CURRENT_GUEST_ID) {
  if (!review.createdAt) return false;
  // Mock authorship: editable seeded dinner review belongs to current guest; submitted reviews carry marker.
  const marker = (review as Review & { reviewerUserId?: string }).reviewerUserId;
  const isAuthor = marker ? marker === reviewerUserId : review.id === REVIEW_IDS.dinnerEditable;
  if (!isAuthor) return false;
  const ageMs = Date.now() - new Date(review.createdAt).getTime();
  return ageMs <= 48 * 60 * 60 * 1000;
}

// Exposed for tests/debugging.
export function resetReviewStore() {
  store.clear();
  seedReviews();
}
