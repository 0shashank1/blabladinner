import { NextResponse } from "next/server";
import { getHostProfile, setHostProfile } from "@/mocks/host-store";

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/hosts/me/profile`, { headers: { Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  return NextResponse.json(getHostProfile() ?? { hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", displayName: "Host", verificationStatus: "UNVERIFIED", cuisines: [], languages: [] });
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => ({}));
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/hosts/me/profile`, { method: "PUT", headers: { "Content-Type": "application/json", Accept: "application/json", ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}) }, body: JSON.stringify(body), cache: "no-store" });
    return NextResponse.json(await upstream.json().catch(() => null), { status: upstream.status });
  }
  const profile = setHostProfile({ hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", verificationStatus: "UNVERIFIED", rating: { average: 4.8, count: 0 }, ...body });
  return NextResponse.json(profile);
}
