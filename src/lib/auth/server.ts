import { NextResponse } from "next/server";
import { cookieOptions, REFRESH_COOKIE, REFRESH_EXPIRES_COOKIE, ACCESS_COOKIE } from "./cookies";
import type { ApiAuthResponse } from "./session";

export function getApiBase() {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  if (!base || base === "mock") return null;
  return base.replace(/\/$/, "");
}

export function withAuthCookies(res: NextResponse, payload: ApiAuthResponse) {
  res.cookies.set(REFRESH_COOKIE, payload.refreshToken, {
    ...cookieOptions,
    expires: new Date(payload.refreshTokenExpiresAt),
  });
  res.cookies.set(ACCESS_COOKIE, payload.token, {
    ...cookieOptions,
    expires: new Date(payload.expiresAt),
  });
  res.cookies.set(REFRESH_EXPIRES_COOKIE, payload.refreshTokenExpiresAt, {
    ...cookieOptions,
    httpOnly: false,
    expires: new Date(payload.refreshTokenExpiresAt),
  });
  return res;
}

export function clearAuthCookies(res: NextResponse) {
  res.cookies.set(REFRESH_COOKIE, "", { ...cookieOptions, expires: new Date(0) });
  res.cookies.set(ACCESS_COOKIE, "", { ...cookieOptions, expires: new Date(0) });
  res.cookies.set(REFRESH_EXPIRES_COOKIE, "", { ...cookieOptions, httpOnly: false, expires: new Date(0) });
  return res;
}

export function sessionPayload(data: ApiAuthResponse) {
  return {
    user: { id: data.id, email: data.email, roles: data.roles },
    accessToken: data.token,
    expiresAt: data.expiresAt,
    refreshTokenExpiresAt: data.refreshTokenExpiresAt,
  };
}
