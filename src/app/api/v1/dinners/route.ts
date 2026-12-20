import { NextResponse } from "next/server";
import { dinnerStore } from "@/mocks/host-store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", "Idempotency-Key": idem, ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(body), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const dinner = {
    id: crypto.randomUUID(), hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", status: "DRAFT", version: 1,
    title: body.title, description: body.description, menuId: body.menuId,
    startAt: body.schedule?.startAt, endAt: body.schedule?.endAt, timeZone: body.schedule?.timeZone, bookingClosesAt: body.schedule?.bookingClosesAt,
    capacity: body.capacity, pricePerSlot: body.pricePerSlot, bookingPolicy: body.bookingPolicy, cancellationPolicy: body.cancellationPolicy,
  };
  dinnerStore.unshift(dinner as never);
  return NextResponse.json(dinner);
}
