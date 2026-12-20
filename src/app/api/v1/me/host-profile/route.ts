import { NextResponse } from "next/server";
import { getHostProfile, setHostProfile } from "@/mocks/host-store";
import { defaultHostProfile, normalizeHostRequest } from "@/mocks/profile-store";

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/me/host-profile`, {
      headers: {
        Accept: "application/json",
        ...(request.headers.get("authorization") ? { Authorization: request.headers.get("authorization")! } : {}),
      },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }
  return NextResponse.json(getHostProfile() ?? defaultHostProfile());
}

export async function PUT(request: Request) {
  const body = await request.json().catch(() => null);
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/me/host-profile`, {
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

  const normalized = normalizeHostRequest(body);
  if ("error" in normalized) return NextResponse.json(normalized.error, { status: normalized.error.status });
  const current = getHostProfile() ?? defaultHostProfile();
  return NextResponse.json(
    setHostProfile({
      ...current,
      ...normalized.data,
      hostId: current.hostId,
      rating: current.rating,
      verificationStatus: current.verificationStatus,
    }),
  );
}
