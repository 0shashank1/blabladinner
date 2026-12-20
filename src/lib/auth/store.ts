"use client";

import type { AuthSession } from "./session";

type Listener = () => void;

let session: AuthSession | null = null;
const listeners = new Set<Listener>();

export function getSession() {
  return session;
}

export function setSession(next: AuthSession | null) {
  session = next;
  for (const l of listeners) l();
}

export function subscribeSession(listener: Listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getAccessToken() {
  return session?.accessToken ?? null;
}
