import { NextResponse } from "next/server";
import { getBooking, saveBooking } from "@/mocks/booking-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/bookings/${id}/approve`, { method: "POST", headers: { Accept: "application/json", "Content-Type": "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(await request.json().catch(()=>({}))), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const booking = getBooking(id);
  if (!booking) return NextResponse.json({ title: "Booking not found", status: 404 }, { status: 404 });
  booking.status = "CONFIRMED"; saveBooking(booking); return NextResponse.json(booking);
}
