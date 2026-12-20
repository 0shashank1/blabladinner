import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { addReply } from "@/mocks/review-store";

type ReplyToReviewRequest = components["schemas"]["ReplyToReviewRequest"];

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = (await request.json().catch(() => null)) as ReplyToReviewRequest | null;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/reviews/${id}/reply`, {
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

  if (!body || typeof body.body !== "string" || !body.body.trim()) {
    return NextResponse.json({ title: "Reply body is required", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }
  if (body.body.length > 2000) {
    return NextResponse.json({ title: "Reply body must be 2000 characters or fewer", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }

  const review = addReply(id, body.body);
  if (!review) return NextResponse.json({ title: "Review not found", status: 404 }, { status: 404 });
  return NextResponse.json(review);
}
