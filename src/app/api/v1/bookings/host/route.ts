import { NextResponse } from "next/server";
import { listBookings } from "@/mocks/booking-store";
import { dinnerStore } from "@/mocks/host-store";

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = new URL(request.url);
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/bookings${url.search}`, { headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const hostDinnerIds = new Set(dinnerStore.map((d) => (d as { id?: string }).id).filter(Boolean));
  const items = listBookings().filter((b) => !b.dinnerId || hostDinnerIds.has(b.dinnerId) || hostDinnerIds.size === 0);
  return NextResponse.json({ items, page: { limit: 20, nextCursor: null } });
}
