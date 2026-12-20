import { NextResponse } from "next/server";
import { getMockDinner } from "@/mocks/fixtures/dinner-details";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}`, { headers: { Accept: "application/json" }, cache: "no-store" });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const dinner = getMockDinner(id);
  if (!dinner) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
  return NextResponse.json(dinner);
}
