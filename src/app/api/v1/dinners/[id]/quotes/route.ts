import { NextResponse } from "next/server";
import { makeMockQuote } from "@/mocks/fixtures/dinner-details";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}/quotes`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const slots = typeof body?.slots === "number" ? body.slots : 1;
  const quote = makeMockQuote(id, slots);
  if (!quote) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
  return NextResponse.json(quote);
}
