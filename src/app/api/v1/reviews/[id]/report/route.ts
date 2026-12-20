import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { reportReview } from "@/mocks/review-store";

type ReportReviewRequest = components["schemas"]["ReportReviewRequest"];

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as ReportReviewRequest | null;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/reviews/${id}/report`, {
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

  if (!body || typeof body.reason !== "string" || !body.reason.trim()) {
    return NextResponse.json({ title: "Report reason is required", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }

  const result = reportReview(id, body.reason);
  if (!result) return NextResponse.json({ title: "Review not found", status: 404 }, { status: 404 });
  return NextResponse.json(result);
}
