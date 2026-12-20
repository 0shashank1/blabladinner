import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clearAuthCookies, getApiBase, sessionPayload, withAuthCookies } from "@/lib/auth/server";
import { ACCESS_COOKIE, REFRESH_COOKIE } from "@/lib/auth/cookies";
import type { ApiAuthResponse } from "@/lib/auth/session";

export async function POST() {
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const accessToken = cookieStore.get(ACCESS_COOKIE)?.value;
  if (!refreshToken) {
    const res = NextResponse.json({ title: "Not authenticated", status: 401, code: "NOT_AUTHENTICATED" }, { status: 401 });
    return clearAuthCookies(res);
  }

  const base = getApiBase();
  if (!base) {
    const now = Date.now();
    const data: ApiAuthResponse = {
      id: "00000000-0000-0000-0000-000000000001",
      email: "guest@example.com",
      roles: refreshToken.includes("host") ? ["GUEST", "HOST"] : ["GUEST"],
      token: `mock-access-${now}`,
      refreshToken,
      expiresAt: new Date(now + 15 * 60_000).toISOString(),
      refreshTokenExpiresAt: new Date(now + 7 * 24 * 60 * 60_000).toISOString(),
    };
    const res = NextResponse.json(sessionPayload(data));
    return withAuthCookies(res, data);
  }

  if (!accessToken) {
    const res = NextResponse.json({ title: "Session refresh requires login", status: 401, code: "NOT_AUTHENTICATED" }, { status: 401 });
    return clearAuthCookies(res);
  }

  const upstream = await fetch(`${base}/api/v1/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
      Authorization: `Bearer ${accessToken}`,
    },
    body: JSON.stringify({ refreshToken }),
    cache: "no-store",
  });
  const data = await upstream.json().catch(() => null);
  const res = NextResponse.json(data, { status: upstream.status });
  if (upstream.ok && data?.refreshToken) return withAuthCookies(res, data as ApiAuthResponse);
  if (upstream.status === 401) return clearAuthCookies(res);
  return res;
}
