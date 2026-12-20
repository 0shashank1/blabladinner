import type { components } from "@/lib/api/schema";
import { getMockDinner } from "./dinner-details";

type Booking = components["schemas"]["BookingResponse"];

const now = () => new Date().toISOString();

export function createMockBooking(input: {
  id: string;
  dinnerId: string;
  slots: number;
  guestId?: string;
  attendees?: components["schemas"]["AttendeeRequest"][];
  guestNote?: string;
  pricingVersion?: number;
}): Booking {
  const dinner = getMockDinner(input.dinnerId);
  const amount = (dinner?.pricePerSlot?.amount ?? 100000) * input.slots;
  const fee = Math.round(amount * 0.1);
  const tax = Math.round(amount * 0.05);
  const total = amount + fee + tax;
  const currency = dinner?.pricePerSlot?.currency ?? "INR";
  const mode = dinner?.bookingMode ?? "INSTANT";
  return {
    id: input.id,
    dinnerId: input.dinnerId,
    hostId: dinner?.hostId,
    guestId: input.guestId ?? "00000000-0000-0000-0000-000000000001",
    status: mode === "REQUIRES_APPROVAL" ? "PENDING_HOST_APPROVAL" : "CONFIRMED",
    version: 1,
    slots: input.slots,
    attendees: input.attendees ?? [{ displayName: "You", isPrimary: true }],
    bill: {
      currency,
      lines: [
        { code: "SEAT", description: `${input.slots} seat${input.slots === 1 ? "" : "s"}`, quantity: input.slots, amount: { amount, currency } },
        { code: "PLATFORM_FEE", description: "Service fee", quantity: 1, amount: { amount: fee, currency } },
        { code: "TAX", description: "Tax", quantity: 1, amount: { amount: tax, currency } },
      ],
      subtotal: { amount, currency },
      platformFee: { amount: fee, currency },
      tax: { amount: tax, currency },
      total: { amount: total, currency },
      paymentMode: "PAY_ON_ARRIVAL",
    },
    bookingMode: mode,
    dinnerTiming: dinner?.startAt ? { startAt: dinner.startAt, timeZone: dinner.timeZone } : undefined,
    cancellationPolicy: dinner?.cancellationPolicy,
    guestNote: input.guestNote ?? null,
    decision: mode === "REQUIRES_APPROVAL" ? null : { decidedAt: now(), decidedBy: dinner?.hostId, reason: null },
    cancellation: null,
  };
}
