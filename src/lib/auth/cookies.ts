export const REFRESH_COOKIE = "bbd_refresh";
export const REFRESH_EXPIRES_COOKIE = "bbd_refresh_exp";
export const ACCESS_COOKIE = "bbd_access";

export const cookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
