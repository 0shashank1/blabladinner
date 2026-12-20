"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { setSession } from "@/lib/auth/store";
import type { components } from "@/lib/api/schema";

export type GuestProfile = components["schemas"]["GuestProfileResponse"];
export type GuestProfileRequest = components["schemas"]["GuestProfileRequest"];
export type HostProfile = components["schemas"]["HostProfileResponse"];
export type HostProfileRequest = components["schemas"]["HostProfileRequest"];
export type RevokeSessionResponse = components["schemas"]["RevokeSessionResponse"];

async function authFetch<T>(input: string, init: RequestInit = {}, token?: string | null): Promise<T> {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const res = await fetch(input, { ...init, headers });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw data ?? { title: "Request failed", status: res.status };
  return data as T;
}

export function useGuestProfile() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["profiles", "guest"],
    queryFn: async () => authFetch<GuestProfile>("/api/v1/me/guest-profile", {}, session?.accessToken),
  });
}

export function useSaveGuestProfile() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: GuestProfileRequest) =>
      authFetch<GuestProfile>("/api/v1/me/guest-profile", { method: "PUT", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (profile) => {
      qc.invalidateQueries({ queryKey: ["profiles"] });
      qc.setQueryData(["profiles", "guest"], profile);
    },
  });
}

export function useMyHostProfile() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["profiles", "host"],
    queryFn: async () => authFetch<HostProfile>("/api/v1/me/host-profile", {}, session?.accessToken),
  });
}

export function useSaveMyHostProfile() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: HostProfileRequest) =>
      authFetch<HostProfile>("/api/v1/me/host-profile", { method: "PUT", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (profile) => {
      qc.invalidateQueries({ queryKey: ["profiles"] });
      qc.setQueryData(["profiles", "host"], profile);
    },
  });
}

export function useLogoutEverywhere() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const data = await authFetch<RevokeSessionResponse>(
        "/api/auth/logout",
        { method: "POST", body: JSON.stringify({ all: true, accessToken: session?.accessToken }) },
        session?.accessToken,
      );
      setSession(null);
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["profiles"] });
    },
  });
}
