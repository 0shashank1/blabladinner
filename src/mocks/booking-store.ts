import type { components } from "@/lib/api/schema";

type Booking = components["schemas"]["BookingResponse"];

const g = globalThis as unknown as { __bbdBookings?: Map<string, Booking> };
const store = g.__bbdBookings ?? new Map<string, Booking>();
g.__bbdBookings = store;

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
