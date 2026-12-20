import { NextResponse } from "next/server";
import { getBooking, saveBooking } from "@/mocks/booking-store";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/bookings/${id}`, {
      headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const booking = getBooking(id);
  if (!booking) return NextResponse.json({ title: "Booking not found", status: 404 }, { status: 404 });
  if (booking.status === "REQUESTED") {
    booking.status = booking.bookingMode === "REQUIRES_APPROVAL" ? "PENDING_HOST_APPROVAL" : "CONFIRMED";
    saveBooking(booking);
  }
  return NextResponse.json(booking);
}
