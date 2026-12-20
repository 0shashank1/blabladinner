import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { listBookings } from "@/mocks/booking-store";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = new URL(request.url);
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}/bookings${url.search}`, {
      headers: {
        Accept: "application/json",
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      cache: "no-store",
    });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const items = listBookings().filter((b) => b.dinnerId === id);
  const response: components["schemas"]["BookingListResponse"] = {
    items,
    page: { limit: 20, nextCursor: null },
  };
  return NextResponse.json(response);
}
