import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { listReviews, submitReview } from "@/mocks/review-store";

type SubmitReviewRequest = components["schemas"]["SubmitReviewRequest"];

function isSubmitReviewRequest(value: unknown): value is SubmitReviewRequest {
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  const subject = v.subject as Record<string, unknown> | undefined;
  return (
    typeof v.bookingId === "string" &&
    !!subject &&
    typeof subject.type === "string" &&
    typeof subject.id === "string" &&
    typeof v.overall === "number" &&
    typeof v.body === "string"
  );
}

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = new URL(request.url);
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/reviews${url.search}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }

  const subjectType = url.searchParams.get("subjectType");
  const subjectId = url.searchParams.get("subjectId");
  const status = url.searchParams.get("status");
  const items = listReviews(subjectType, subjectId, status);
  return NextResponse.json({ items, page: { limit: 20, nextCursor: null } });
}

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key");
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/reviews`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
        ...(idem ? { "Idempotency-Key": idem } : {}),
      },
      body: JSON.stringify(body ?? {}),
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }

  if (!isSubmitReviewRequest(body)) {
    return NextResponse.json({ title: "Invalid review payload", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }
  if (body.overall < 1 || body.overall > 5) {
    return NextResponse.json({ title: "Overall score must be between 1 and 5", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }
  if (body.body.length > 2000) {
    return NextResponse.json({ title: "Review body must be 2000 characters or fewer", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }

  const result = submitReview(body);
  if ("error" in result) {
    return NextResponse.json({ title: result.error.title, status: result.error.status, code: result.error.code }, { status: result.error.status });
  }
  return NextResponse.json(result);
}
