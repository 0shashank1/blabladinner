import { NextResponse } from "next/server";
import type { components } from "@/lib/api/schema";
import { ratingSummary } from "@/mocks/review-store";

type ReviewSubjectType = components["schemas"]["ReviewSubjectType"];

function isSubjectType(value: string): value is ReviewSubjectType {
  return value === "DINNER" || value === "HOST" || value === "MENU" || value === "GUEST";
}

export async function GET(request: Request, { params }: { params: Promise<{ subjectType: string; subjectId: string }> }) {
  const { subjectType, subjectId } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = new URL(request.url);
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/ratings/${subjectType}/${subjectId}${url.search}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }

  if (!isSubjectType(subjectType)) {
    return NextResponse.json({ title: "Invalid subject type", status: 400, code: "VALIDATION_FAILED" }, { status: 400 });
  }

  return NextResponse.json(ratingSummary(subjectType, subjectId));
}
