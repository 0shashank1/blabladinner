import { NextResponse } from "next/server";
import { restoreReview } from "@/mocks/review-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/admin/reviews/${id}/restore`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const result = restoreReview(id);
  if (!result) return NextResponse.json({ title: "Review not found", status: 404 }, { status: 404 });
  return NextResponse.json(result);
}
