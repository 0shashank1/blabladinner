import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { getDinner, updateDinner } from "@/mocks/host-store";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as components["schemas"]["SetDinnerCapacityPriceRequest"];
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}/capacity-price`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        "Idempotency-Key": idem,
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const dinner = getDinner(id);
  if (!dinner) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
  const pricingChanged = JSON.stringify(dinner.pricePerSlot) !== JSON.stringify(body.pricePerSlot);
  const updated = updateDinner(id, {
    capacity: {
      totalSlots: body.totalSlots,
      minSlotsPerBooking: body.minSlotsPerBooking,
      maxSlotsPerBooking: body.maxSlotsPerBooking,
    },
    availableSlots: body.totalSlots,
    pricePerSlot: body.pricePerSlot,
    pricingVersion: pricingChanged ? (dinner.pricingVersion ?? 1) + 1 : (dinner.pricingVersion ?? 1),
  });
  return NextResponse.json(updated);
}
