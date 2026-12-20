import { NextResponse } from "next/server";
import { getMockHost } from "@/mocks/fixtures/dinner-details";

export async function GET(_request: Request, { params }: { params: Promise<{ hostId: string }> }) {
  const { hostId } = await params;
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/hosts/${hostId}`, { headers: { Accept: "application/json" }, cache: "no-store" });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  const host = getMockHost(hostId);
  if (!host) return NextResponse.json({ title: "Host not found", status: 404 }, { status: 404 });
  return NextResponse.json(host);
}
