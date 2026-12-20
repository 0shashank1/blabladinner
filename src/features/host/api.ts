"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import type { components } from "@/lib/api/schema";

type Menu = components["schemas"]["MenuResponseV1"];
type Dinner = components["schemas"]["DinnerResponse"];
type Booking = components["schemas"]["BookingResponse"];

async function authFetch(input: string, init: RequestInit = {}, token?: string | null) {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const res = await fetch(input, { ...init, headers });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw data ?? { title: "Request failed", status: res.status };
  return data;
}

export function useMyMenus() {
  const { session } = useSession();
  return useQuery({ queryKey: ["menus", "mine"], queryFn: async () => ((await authFetch("/api/v1/menus", {}, session?.accessToken))?.items ?? []) as Menu[] });
}
export function useCreateMenu() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async (body: components["schemas"]["CreateMenuRequestV1"]) => authFetch("/api/v1/menus", { method: "POST", body: JSON.stringify(body) }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useActivateMenu() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async (menuId: string) => authFetch(`/api/v1/menus/${menuId}/activate`, { method: "POST" }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useMyDinners() {
  const { session } = useSession();
  return useQuery({ queryKey: ["dinners", "mine"], queryFn: async () => ((await authFetch("/api/v1/dinners/mine", {}, session?.accessToken))?.items ?? []) as Dinner[] });
}
export function useCreateDinner() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async (body: components["schemas"]["DraftDinnerRequest"]) => authFetch("/api/v1/dinners", { method: "POST", body: JSON.stringify(body), headers: { "Idempotency-Key": crypto.randomUUID() } }, session?.accessToken) as Promise<Dinner>, onSuccess: () => qc.invalidateQueries({ queryKey: ["dinners"] }) });
}
export function useDinnerAction() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ id, action }: { id: string; action: "publish" | "close-booking" | "cancel" }) => authFetch(`/api/v1/dinners/${id}/${action}`, { method: "POST", body: action === "cancel" ? JSON.stringify({ reason: "Cancelled by host" }) : undefined }, session?.accessToken) as Promise<Dinner>, onSuccess: () => qc.invalidateQueries({ queryKey: ["dinners"] }) });
}
export function useHostBookings() {
  const { session } = useSession();
  // no dedicated host booking list endpoint in brief mock; reuse mine list and show all for now
  return useQuery({ queryKey: ["bookings", "host"], queryFn: async () => ((await authFetch("/api/v1/bookings", {}, session?.accessToken))?.items ?? []) as Booking[] });
}
export function useBookingDecision() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ id, action }: { id: string; action: "approve" | "reject" }) => authFetch(`/api/v1/bookings/${id}/${action}`, { method: "POST", body: JSON.stringify({}) }, session?.accessToken) as Promise<Booking>, onSuccess: () => qc.invalidateQueries({ queryKey: ["bookings"] }) });
}
