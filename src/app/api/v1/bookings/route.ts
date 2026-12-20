import { NextResponse } from "next/server";
import { createIdempotencyKey } from "@/lib/idempotency";
import { createMockBooking } from "@/mocks/fixtures/bookings";
import { listBookings, saveBooking } from "@/mocks/booking-store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") || createIdempotencyKey();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/bookings`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", "Idempotency-Key": idem, ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }

  const booking = createMockBooking({
    id: crypto.randomUUID(),
    dinnerId: String(body?.dinnerId ?? ""),
    slots: Number(body?.slots ?? 1),
    attendees: body?.attendees,
    guestNote: body?.guestNote,
    pricingVersion: body?.quotedPricingVersion,
  });
  // Simulate async confirmation for instant bookings: start as REQUESTED then confirm on next fetch.
  if (booking.bookingMode === "INSTANT") booking.status = "REQUESTED";
  saveBooking(booking);
  return NextResponse.json(booking, { status: 200 });
}

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = new URL(request.url);
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/bookings${url.search}`, {
      headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const status = url.searchParams.get("status");
  const items = listBookings().filter((b) => !status || b.status === status);
  return NextResponse.json({ items, page: { limit: 20, nextCursor: null } });
}
