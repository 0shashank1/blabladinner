"use client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import type { components } from "@/lib/api/schema";

export type Menu = components["schemas"]["MenuResponseV1"];
export type Dinner = components["schemas"]["DinnerResponse"];
export type Booking = components["schemas"]["BookingResponse"];
export type HostProfile = components["schemas"]["HostProfileResponse"];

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
export function useMenuAction() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({
    mutationFn: async (args: { menuId: string; action: "activate" | "archive" }) => authFetch(`/api/v1/menus/${args.menuId}/${args.action}`, { method: "POST" }, session?.accessToken) as Promise<Menu>,
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }),
  });
}
export function useAddSection() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ menuId, body }: { menuId: string; body: components["schemas"]["AddMenuSectionRequest"] }) => authFetch(`/api/v1/menus/${menuId}/sections`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useUpdateSection() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ menuId, sectionId, body }: { menuId: string; sectionId: string; body: components["schemas"]["UpdateMenuSectionRequest"] }) => authFetch(`/api/v1/menus/${menuId}/sections/${sectionId}`, { method: "PUT", body: JSON.stringify(body) }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useDeleteSection() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ menuId, sectionId }: { menuId: string; sectionId: string }) => authFetch(`/api/v1/menus/${menuId}/sections/${sectionId}`, { method: "DELETE" }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useAddItem() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ menuId, sectionId, body }: { menuId: string; sectionId: string; body: components["schemas"]["AddMenuItemRequest"] }) => authFetch(`/api/v1/menus/${menuId}/sections/${sectionId}/items`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useUpdateItem() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ menuId, sectionId, itemId, body }: { menuId: string; sectionId: string; itemId: string; body: components["schemas"]["UpdateMenuItemRequest"] }) => authFetch(`/api/v1/menus/${menuId}/sections/${sectionId}/items/${itemId}`, { method: "PUT", body: JSON.stringify(body) }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useDeleteItem() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ menuId, sectionId, itemId }: { menuId: string; sectionId: string; itemId: string }) => authFetch(`/api/v1/menus/${menuId}/sections/${sectionId}/items/${itemId}`, { method: "DELETE" }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
}
export function useReorderMenu() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ menuId, body }: { menuId: string; body: components["schemas"]["ReorderMenuRequest"] }) => authFetch(`/api/v1/menus/${menuId}/reorder`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken) as Promise<Menu>, onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }) });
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
  return useQuery({ queryKey: ["bookings", "host"], queryFn: async () => ((await authFetch("/api/v1/bookings/host", {}, session?.accessToken))?.items ?? []) as Booking[] });
}
export function useBookingDecision() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async ({ id, action }: { id: string; action: "approve" | "reject" }) => authFetch(`/api/v1/bookings/${id}/${action}`, { method: "POST", body: JSON.stringify({}) }, session?.accessToken) as Promise<Booking>, onSuccess: () => qc.invalidateQueries({ queryKey: ["bookings"] }) });
}

export function useHostProfile() {
  const { session } = useSession();
  return useQuery({ queryKey: ["host", "me", "profile"], queryFn: async () => (await authFetch("/api/v1/hosts/me/profile", {}, session?.accessToken)) as HostProfile, enabled: !!session });
}
export function useSaveHostProfile() {
  const { session } = useSession(); const qc = useQueryClient();
  return useMutation({ mutationFn: async (body: components["schemas"]["HostProfileRequest"]) => (await authFetch("/api/v1/hosts/me/profile", { method: "PUT", body: JSON.stringify(body) }, session?.accessToken)) as HostProfile, onSuccess: () => qc.invalidateQueries({ queryKey: ["host", "me", "profile"] }) });
}
