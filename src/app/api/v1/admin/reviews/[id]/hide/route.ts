import { NextResponse } from "next/server";
import { hideReview } from "@/mocks/review-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/admin/reviews/${id}/hide`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const reason = body && typeof body === "object" && typeof (body as { reason?: unknown }).reason === "string" ? (body as { reason: string }).reason : undefined;
  const result = hideReview(id, reason);
  if (!result) return NextResponse.json({ title: "Review not found", status: 404 }, { status: 404 });
  return NextResponse.json(result);
}
