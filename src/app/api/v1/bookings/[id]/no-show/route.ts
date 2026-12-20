import { NextResponse } from "next/server";
import { getBooking, saveBooking } from "@/mocks/booking-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/bookings/${id}/no-show`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Idempotency-Key": idem,
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      cache: "no-store",
    });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const booking = getBooking(id);
  if (!booking) return NextResponse.json({ title: "Booking not found", status: 404 }, { status: 404 });
  booking.status = "NO_SHOW";
  saveBooking(booking);
  return NextResponse.json(booking);
}
