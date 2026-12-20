import { beforeEach, describe, expect, it } from "vitest";
import {
  addReply,
  editReview,
  listMyReviewOpportunities,
  ratingSummary,
  reportReview,
  resetReviewStore,
  submitReview,
  MOCK_GUEST_ID,
} from "./review-store";
import { MOCK_COMPLETED_BOOKING_ID, MOCK_HOST_FLOW_BOOKING_ID } from "./booking-store";

describe("review-store", () => {
  beforeEach(() => {
    resetReviewStore();
  });

  it("includes OPEN and COMPLETED review opportunities for seeded completed bookings", () => {
    const opportunities = listMyReviewOpportunities(MOCK_GUEST_ID);
    const guestFlow = opportunities.find((o) => o.bookingId === MOCK_COMPLETED_BOOKING_ID);
    const hostFlow = opportunities.find((o) => o.bookingId === MOCK_HOST_FLOW_BOOKING_ID);

    expect(guestFlow).toBeDefined();
    expect(hostFlow).toBeDefined();

    const statuses = (guestFlow?.slots ?? []).map((s) => s.status);
    expect(statuses).toContain("COMPLETED");
    expect(statuses).toContain("OPEN");

    const hostGuestSlot = hostFlow?.slots?.find((s) => s.subject?.type === "GUEST");
    expect(hostGuestSlot?.status).toBe("OPEN");
    expect(hostGuestSlot?.reviewId).toBeNull();
  });

  it("submits a review and edits it with incremented version", () => {
    const created = submitReview({
      bookingId: MOCK_COMPLETED_BOOKING_ID,
      subject: { type: "MENU", id: "menu-1111" },
      overall: 4,
      title: "Tasty",
      body: "The menu was well balanced.",
      criteria: [{ criterion: "TASTE", score: 4 }],
    });

    expect("error" in created).toBe(false);
    if ("error" in created) return;

    expect(created.version).toBe(1);

    const edited = editReview(created.id ?? "", {
      overall: 5,
      title: "Even better",
      body: "After thinking more, it was excellent.",
      criteria: [{ criterion: "TASTE", score: 5 }],
    });

    expect(edited?.version).toBe(2);
    expect(edited?.overall).toBe(5);
    expect(edited?.body).toContain("excellent");
  });

  it("adds a reply and reports a review", () => {
    const created = submitReview({
      bookingId: "booking-reply-test",
      subject: { type: "DINNER", id: "dinner-reply-test" },
      overall: 3,
      body: "It was okay.",
    });
    expect("error" in created).toBe(false);
    if ("error" in created) return;

    const replied = addReply(created.id ?? "", "Thanks for sharing your feedback.");
    expect(replied?.reply?.body).toContain("Thanks");

    const reported = reportReview(created.id ?? "", "Spam content");
    expect(reported).toEqual({ reviewId: created.id, reported: true });
  });

  it("computes rating summary average, count, and distribution", () => {
    const subject = { type: "HOST" as const, id: "host-summary-test" };

    const first = submitReview({ bookingId: "booking-s1", subject, overall: 5, body: "Great host." });
    const second = submitReview({ bookingId: "booking-s2", subject, overall: 3, body: "Decent host." });
    expect("error" in first).toBe(false);
    expect("error" in second).toBe(false);

    const summary = ratingSummary("HOST", "host-summary-test");
    expect(summary.count).toBe(2);
    expect(summary.average).toBe(4);
    expect(summary.distribution).toMatchObject({ 1: 0, 2: 0, 3: 1, 4: 0, 5: 1 });
  });
});
