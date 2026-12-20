"use client";

import { setSession } from "./store";
import type { AuthSession } from "./session";

let refreshPromise: Promise<AuthSession | null> | null = null;

async function readJson(res: Response) {
  const text = await res.text();
  try { return text ? JSON.parse(text) : null; } catch { return null; }
}

export async function login(payload: { email: string; password: string; device?: string }) {
  const res = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await readJson(res);
  if (!res.ok) throw data ?? { title: "Unable to log in", status: res.status };
  setSession(data as AuthSession);
  return data as AuthSession;
}

export async function register(payload: { firstName: string; lastName: string; email: string; password: string; device?: string }) {
  const res = await fetch("/api/auth/register", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await readJson(res);
  if (!res.ok) throw data ?? { title: "Unable to create account", status: res.status };
  setSession(data as AuthSession);
  return data as AuthSession;
}

export async function refreshSession(): Promise<AuthSession | null> {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      const res = await fetch("/api/auth/refresh", { method: "POST" });
      const data = await readJson(res);
      if (!res.ok) {
        setSession(null);
        return null;
      }
      setSession(data as AuthSession);
      return data as AuthSession;
    })().finally(() => {
      refreshPromise = null;
    });
  }
  return refreshPromise;
}

export async function logout(accessToken?: string | null) {
  await fetch("/api/auth/logout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ accessToken }),
  }).catch(() => null);
  setSession(null);
}

export async function fetchWithAuth(input: RequestInfo | URL, init: RequestInit = {}, accessToken?: string | null) {
  const headers = new Headers(init.headers);
  if (accessToken) headers.set("Authorization", `Bearer ${accessToken}`);
  let res = await fetch(input, { ...init, headers });
  if (res.status !== 401) return res;
  const refreshed = await refreshSession();
  if (!refreshed?.accessToken) return res;
  const retryHeaders = new Headers(init.headers);
  retryHeaders.set("Authorization", `Bearer ${refreshed.accessToken}`);
  res = await fetch(input, { ...init, headers: retryHeaders });
  return res;
}
