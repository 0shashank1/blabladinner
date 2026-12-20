import { NextResponse } from "next/server";
import { getDinner, updateDinner } from "@/mocks/host-store";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const idem = request.headers.get("Idempotency-Key") ?? crypto.randomUUID();
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/dinners/${id}/reopen-booking`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Idempotency-Key": idem,
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      cache: "no-store",
    });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const dinner = getDinner(id);
  if (!dinner) return NextResponse.json({ title: "Dinner not found", status: 404 }, { status: 404 });
  const updated = updateDinner(id, { status: "PUBLISHED" });
  return NextResponse.json(updated);
}
