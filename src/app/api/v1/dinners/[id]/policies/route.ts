import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { getDinner, updateDinner } from "@/mocks/host-store";

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await request.json().catch(() => ({}))) as components["schemas"]["SetDinnerPoliciesRequest"];
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}/policies`, {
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
  const updated = updateDinner(id, {
    bookingPolicy: body.bookingPolicy ?? dinner.bookingPolicy,
    cancellationPolicy: body.cancellationPolicy ?? dinner.cancellationPolicy,
    houseRules: body.houseRules ?? dinner.houseRules,
    dietaryTags: body.dietaryTags ?? dinner.dietaryTags,
    cuisineTags: body.cuisineTags ?? dinner.cuisineTags,
  });
  return NextResponse.json(updated);
}
