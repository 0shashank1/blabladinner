import { NextResponse } from "next/server";
import { getBooking, saveBooking } from "@/mocks/booking-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/bookings/${id}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const booking = getBooking(id);
  if (!booking) return NextResponse.json({ title: "Booking not found", status: 404 }, { status: 404 });
  booking.status = "CANCELLED_BY_GUEST";
  booking.cancellation = { cancelledAt: new Date().toISOString(), cancelledBy: booking.guestId, reason: body?.reason ?? null, late: false };
  saveBooking(booking);
  return NextResponse.json(booking);
}
