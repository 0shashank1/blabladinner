import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { dinnerStore } from "@/mocks/host-store";

type DraftDinnerBody = components["schemas"]["DraftDinnerRequest"] & {
  address?: components["schemas"]["Address"];
  geoPoint?: components["schemas"]["GeoPoint"];
  accessNotes?: string;
  houseRules?: string[];
  dietaryTags?: string[];
  cuisineTags?: string[];
  publicArea?: components["schemas"]["PublicArea"];
};

export async function POST(request: Request) {
  const body = (await request.json().catch(() => ({}))) as DraftDinnerBody;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners`, {
      method: "POST",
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
  const dinner: components["schemas"]["DinnerResponse"] & {
    address?: components["schemas"]["Address"];
    geoPoint?: components["schemas"]["GeoPoint"];
    accessNotes?: string;
    houseRules?: string[];
    dietaryTags?: string[];
    cuisineTags?: string[];
  } = {
    id: crypto.randomUUID(),
    hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    status: "DRAFT",
    version: 1,
    title: body.title,
    description: body.description,
    menuId: body.menuId,
    startAt: body.schedule?.startAt,
    endAt: body.schedule?.endAt,
    timeZone: body.schedule?.timeZone,
    bookingClosesAt: body.schedule?.bookingClosesAt,
    capacity: body.capacity,
    availableSlots: body.capacity?.totalSlots,
    pricePerSlot: body.pricePerSlot,
    pricingVersion: 1,
    bookingPolicy: body.bookingPolicy,
    cancellationPolicy: body.cancellationPolicy,
    publicArea: body.publicArea,
    address: body.address,
    geoPoint: body.geoPoint,
    accessNotes: body.accessNotes,
    houseRules: body.houseRules,
    dietaryTags: body.dietaryTags,
    cuisineTags: body.cuisineTags,
  };
  dinnerStore.unshift(dinner);
  return NextResponse.json(dinner);
}
