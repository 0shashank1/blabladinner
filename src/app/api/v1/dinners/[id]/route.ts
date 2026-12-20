import { NextResponse } from "next/server";
import { dinnerStore } from "@/mocks/host-store";
import { getMockDinner } from "@/mocks/fixtures/dinner-details";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}`, { headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const dinner = dinnerStore.find((d) => (d as { id?: string }).id === id) ?? getMockDinner(id);
  if (!dinner) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
  return NextResponse.json(dinner);
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params; const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json", Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(body), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const dinner = dinnerStore.find((d) => (d as { id?: string }).id === id) as Record<string, unknown> | undefined;
  if (!dinner) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
  Object.assign(dinner, body); return NextResponse.json(dinner);
}
