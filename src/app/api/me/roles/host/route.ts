import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clearAuthCookies, getApiBase, sessionPayload, withAuthCookies } from "@/lib/auth/server";
import { ACCESS_COOKIE, REFRESH_COOKIE, REFRESH_EXPIRES_COOKIE } from "@/lib/auth/cookies";
import type { ApiAuthResponse } from "@/lib/auth/session";

export async function POST() {
  const cookieStore = await cookies();
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const refreshTokenExpiresAt = cookieStore.get(REFRESH_EXPIRES_COOKIE)?.value;
  if (!accessToken || !refreshToken || !refreshTokenExpiresAt) {
    return NextResponse.json({ title: "Not authenticated", status: 401, code: "NOT_AUTHENTICATED" }, { status: 401 });
  }

  const base = getApiBase();
  if (!base) {
    const now = Date.now();
    const data: ApiAuthResponse = {
      id: "00000000-0000-0000-0000-000000000001",
      email: "guest@example.com",
      roles: ["GUEST", "HOST"],
      token: `mock-access-${now}`,
      refreshToken: `${refreshToken}-host`,
      expiresAt: new Date(now + 15 * 60_000).toISOString(),
      refreshTokenExpiresAt,
    };
    return withAuthCookies(NextResponse.json(sessionPayload(data)), data);
  }

  const upstream = await fetch(`${base}/api/v1/me/roles/host`, {
    method: "POST",
    headers: { Accept: "application/json", Authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });
  const data = await upstream.json().catch(() => null);
  const res = NextResponse.json(data, { status: upstream.status });
  if (upstream.ok && data?.refreshToken) return withAuthCookies(res, data as ApiAuthResponse);
  if (upstream.status === 401) return clearAuthCookies(res);
  return res;
}
