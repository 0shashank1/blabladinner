import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { editReview, getReview } from "@/mocks/review-store";

type EditReviewRequest = components["schemas"]["EditReviewRequest"];

function isEditReviewRequest(value: unknown): value is EditReviewRequest {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.overall === "number" && typeof v.body === "string";
}

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/reviews/${id}`, {
      headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const review = getReview(id);
  if (!review) return NextResponse.json({ title: "Review not found", status: 404 }, { status: 404 });
  return NextResponse.json(review);
}

export async function PUT(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const body = await request.json().catch(() => null);
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/reviews/${id}`, {
      method: "PUT",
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

  if (!isEditReviewRequest(body)) {
    return NextResponse.json({ title: "Invalid review payload", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }
  if (body.overall < 1 || body.overall > 5) {
    return NextResponse.json({ title: "Overall score must be between 1 and 5", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }
  if (body.body.length > 2000) {
    return NextResponse.json({ title: "Review body must be 2000 characters or fewer", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }

  const review = editReview(id, body);
  if (!review) return NextResponse.json({ title: "Review not found", status: 404 }, { status: 404 });
  return NextResponse.json(review);
}
