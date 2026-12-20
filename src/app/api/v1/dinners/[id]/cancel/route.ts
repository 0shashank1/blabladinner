import { NextResponse } from "next/server";
import { dinnerStore } from "@/mocks/host-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}/cancel`, { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(body), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const dinner = dinnerStore.find((d) => (d as { id?: string }).id === id) as { status?: string } | undefined;
  if (!dinner) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
  dinner.status = "CANCELLED";
  return NextResponse.json(dinner);
}
