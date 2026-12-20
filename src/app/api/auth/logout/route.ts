import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { clearAuthCookies, getApiBase } from "@/lib/auth/server";
import { REFRESH_COOKIE } from "@/lib/auth/cookies";

export async function POST(request: Request) {
  const body = await request.json().catch(() => ({}));
  const cookieStore = await cookies();
  const refreshToken = cookieStore.get(REFRESH_COOKIE)?.value;
  const base = getApiBase();

  if (base && refreshToken && body?.accessToken) {
    await fetch(`${base}/api/v1/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
        Authorization: `Bearer ${body.accessToken}`,
      },
      body: JSON.stringify({ refreshToken, all: !!body?.all }),
      cache: "no-store",
    }).catch(() => null);
  }

  const res = NextResponse.json({ revoked: true });
  return clearAuthCookies(res);
}
