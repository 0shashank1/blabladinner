import { NextResponse } from "next/server";
import { getApiBase, sessionPayload, withAuthCookies } from "@/lib/auth/server";
import type { ApiAuthResponse } from "@/lib/auth/session";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const base = getApiBase();
  if (!base) {
    const now = Date.now();
    const data: ApiAuthResponse = {
      id: "00000000-0000-0000-0000-000000000001",
      email: typeof body?.email === "string" ? body.email : "guest@example.com",
      roles: ["GUEST"],
      token: `mock-access-${now}`,
      refreshToken: `mock-refresh-${now}`,
      expiresAt: new Date(now + 15 * 60_000).toISOString(),
      refreshTokenExpiresAt: new Date(now + 7 * 24 * 60 * 60_000).toISOString(),
    };
    const res = NextResponse.json(sessionPayload(data));
    return withAuthCookies(res, data);
  }
  const upstream = await fetch(`${base}/api/v1/auth/register`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = await upstream.json().catch(() => null);
  const res = NextResponse.json(data, { status: upstream.status });
  if (upstream.ok && data?.refreshToken) return withAuthCookies(res, data as ApiAuthResponse);
  return res;
}
