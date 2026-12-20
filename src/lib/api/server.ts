import type { paths } from "./schema";

const base = process.env.NEXT_PUBLIC_API_BASE_URL;
const apiBase = !base || base === "mock" ? "" : base.replace(/\/$/, "");

export async function serverGet<P extends keyof paths>(path: P, init?: RequestInit) {
  const res = await fetch(`${apiBase}${String(path)}`, {
    ...init,
    headers: { Accept: "application/json", ...(init?.headers ?? {}) },
    cache: "no-store",
  });
  const data = await res.json().catch(() => null);
  return { status: res.status, data };
}
