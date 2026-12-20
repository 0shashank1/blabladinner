import type { components } from "@/lib/api/schema";

type Booking = components["schemas"]["BookingResponse"];

const g = globalThis as unknown as { __bbdBookings?: Map<string, Booking> };
const store = g.__bbdBookings ?? new Map<string, Booking>();
g.__bbdBookings = store;

export const MOCK_CURRENT_GUEST_ID = "00000000-0000-0000-0000-000000000001";
export const MOCK_HOST_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
export const MOCK_OTHER_GUEST_ID = "99999999-9999-4999-8999-999999999999";
export const MOCK_COMPLETED_BOOKING_ID = "77777777-7777-4777-8777-777777777777";
export const MOCK_HOST_FLOW_BOOKING_ID = "77777777-7777-4777-8777-777777777778";

function seedCompletedBookings() {
  const now = Date.now();
  const startAt = new Date(now - 12 * 60 * 60 * 1000).toISOString();
  const baseBill: Booking["bill"] = {
    currency: "INR",
    lines: [
      { code: "SEAT", description: "2 seats", quantity: 2, amount: { amount: 240000, currency: "INR" } },
      { code: "PLATFORM_FEE", description: "Service fee", quantity: 1, amount: { amount: 24000, currency: "INR" } },
      { code: "TAX", description: "Tax", quantity: 1, amount: { amount: 12000, currency: "INR" } },
    ],
    subtotal: { amount: 240000, currency: "INR" },
    platformFee: { amount: 24000, currency: "INR" },
    tax: { amount: 12000, currency: "INR" },
    total: { amount: 276000, currency: "INR" },
    paymentMode: "PAY_ON_ARRIVAL",
  };

  if (!store.has(MOCK_COMPLETED_BOOKING_ID)) {
    store.set(MOCK_COMPLETED_BOOKING_ID, {
      id: MOCK_COMPLETED_BOOKING_ID,
      dinnerId: "11111111-1111-4111-8111-111111111111",
      hostId: MOCK_HOST_ID,
      guestId: MOCK_CURRENT_GUEST_ID,
      status: "COMPLETED",
      version: 1,
      slots: 2,
      attendees: [{ displayName: "You", isPrimary: true }],
      bill: baseBill,
      bookingMode: "INSTANT",
      dinnerTiming: { startAt, timeZone: "Asia/Kolkata" },
      cancellationPolicy: { type: "MODERATE", freeCancellationHoursBeforeStart: 24 },
      guestNote: null,
      decision: { decidedAt: startAt, decidedBy: MOCK_HOST_ID, reason: null },
      cancellation: null,
    });
  }

  if (!store.has(MOCK_HOST_FLOW_BOOKING_ID)) {
    store.set(MOCK_HOST_FLOW_BOOKING_ID, {
      id: MOCK_HOST_FLOW_BOOKING_ID,
      dinnerId: "11111111-1111-4111-8111-111111111111",
      hostId: MOCK_CURRENT_GUEST_ID,
      guestId: MOCK_OTHER_GUEST_ID,
      status: "COMPLETED",
      version: 1,
      slots: 1,
      attendees: [{ displayName: "Guest", isPrimary: true }],
      bill: {
        ...baseBill,
        lines: [
          { code: "SEAT", description: "1 seat", quantity: 1, amount: { amount: 120000, currency: "INR" } },
          { code: "PLATFORM_FEE", description: "Service fee", quantity: 1, amount: { amount: 12000, currency: "INR" } },
          { code: "TAX", description: "Tax", quantity: 1, amount: { amount: 6000, currency: "INR" } },
        ],
        subtotal: { amount: 120000, currency: "INR" },
        platformFee: { amount: 12000, currency: "INR" },
        tax: { amount: 6000, currency: "INR" },
        total: { amount: 138000, currency: "INR" },
      },
      bookingMode: "INSTANT",
      dinnerTiming: { startAt, timeZone: "Asia/Kolkata" },
      cancellationPolicy: { type: "MODERATE", freeCancellationHoursBeforeStart: 24 },
      guestNote: null,
      decision: { decidedAt: startAt, decidedBy: MOCK_CURRENT_GUEST_ID, reason: null },
      cancellation: null,
    });
  }
}

seedCompletedBookings();

export function saveBooking(booking: Booking) {
  if (booking.id) store.set(booking.id, booking);
  return booking;
}

export function getBooking(id: string) {
  return store.get(id) ?? null;
}

export function listBookings() {
  return Array.from(store.values()).sort((a, b) => (b.dinnerTiming?.startAt ?? "").localeCompare(a.dinnerTiming?.startAt ?? ""));
}

