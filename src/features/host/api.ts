"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import type { components } from "@/lib/api/schema";

export type Menu = components["schemas"]["MenuResponseV1"];
export type Dinner = components["schemas"]["DinnerResponse"];
export type Booking = components["schemas"]["BookingResponse"];
export type HostProfile = components["schemas"]["HostProfileResponse"];
export type MenuSection = NonNullable<Menu["sections"]>[number];
export type MenuItem = NonNullable<MenuSection["items"]>[number];

type DraftDinnerRequest = components["schemas"]["DraftDinnerRequest"];
type SetDinnerVenueRequest = components["schemas"]["SetDinnerVenueRequest"];
type DinnerScheduleRequest = components["schemas"]["DinnerScheduleRequest"];
type SetDinnerCapacityPriceRequest = components["schemas"]["SetDinnerCapacityPriceRequest"];
type SetDinnerPoliciesRequest = components["schemas"]["SetDinnerPoliciesRequest"];
type AddMenuSectionRequest = components["schemas"]["AddMenuSectionRequest"];
type UpdateMenuSectionRequest = components["schemas"]["UpdateMenuSectionRequest"];
type AddMenuItemRequest = components["schemas"]["AddMenuItemRequest"];
type UpdateMenuItemRequest = components["schemas"]["UpdateMenuItemRequest"];
type ReorderMenuRequest = components["schemas"]["ReorderMenuRequest"];
type CreateMenuRequestV1 = components["schemas"]["CreateMenuRequestV1"];
type CloneMenuRequest = components["schemas"]["CloneMenuRequest"];
type HostProfileRequest = components["schemas"]["HostProfileRequest"];
type BookingDecisionRequest = components["schemas"]["BookingDecisionRequest"];
type QuoteResponse = components["schemas"]["QuoteResponse"];
type DinnerAction = "publish" | "close-booking" | "reopen-booking" | "complete" | "cancel";
type BookingDecision = "approve" | "reject";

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

function listFrom<T>(data: { items?: T[] } | null): T[] {
  return data?.items ?? [];
}

export function useMyMenus() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["menus", "mine"],
    queryFn: async () => listFrom<Menu>(await authFetch<{ items?: Menu[] }>("/api/v1/menus", {}, session?.accessToken)),
  });
}

export function useMenu(menuId: string | undefined) {
  const { session } = useSession();
  return useQuery({
    queryKey: ["menus", menuId],
    queryFn: async () => authFetch<Menu>(`/api/v1/menus/${menuId}`, {}, session?.accessToken),
    enabled: !!menuId,
  });
}

export function useCreateMenu() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: CreateMenuRequestV1) =>
      authFetch<Menu>("/api/v1/menus", { method: "POST", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }),
  });
}

export function useMenuAction() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, action }: { menuId: string; action: "activate" | "archive" }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/${action}`, { method: "POST" }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useCloneMenu() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, body }: { menuId: string; body: CloneMenuRequest }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/clone`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["menus"] }),
  });
}

export function useAddSection() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, body }: { menuId: string; body: AddMenuSectionRequest }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/sections`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useUpdateSection() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, sectionId, body }: { menuId: string; sectionId: string; body: UpdateMenuSectionRequest }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/sections/${sectionId}`, { method: "PUT", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useDeleteSection() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, sectionId }: { menuId: string; sectionId: string }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/sections/${sectionId}`, { method: "DELETE" }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useAddItem() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, sectionId, body }: { menuId: string; sectionId: string; body: AddMenuItemRequest }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/sections/${sectionId}/items`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useUpdateItem() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, sectionId, itemId, body }: { menuId: string; sectionId: string; itemId: string; body: UpdateMenuItemRequest }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/sections/${sectionId}/items/${itemId}`, { method: "PUT", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useDeleteItem() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, sectionId, itemId }: { menuId: string; sectionId: string; itemId: string }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/sections/${sectionId}/items/${itemId}`, { method: "DELETE" }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useReorderMenu() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ menuId, body }: { menuId: string; body: ReorderMenuRequest }) =>
      authFetch<Menu>(`/api/v1/menus/${menuId}/reorder`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (menu) => {
      qc.invalidateQueries({ queryKey: ["menus"] });
      qc.setQueryData(["menus", menu.id], menu);
    },
  });
}

export function useMyDinners() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["dinners", "mine"],
    queryFn: async () => listFrom<Dinner>(await authFetch<{ items?: Dinner[] }>("/api/v1/dinners/mine", {}, session?.accessToken)),
  });
}

export function useDinner(dinnerId: string | undefined) {
  const { session } = useSession();
  return useQuery({
    queryKey: ["dinners", dinnerId],
    queryFn: async () => authFetch<Dinner>(`/api/v1/dinners/${dinnerId}`, {}, session?.accessToken),
    enabled: !!dinnerId,
  });
}

export function useDraftDinner() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: DraftDinnerRequest) =>
      authFetch<Dinner>(
        "/api/v1/dinners",
        { method: "POST", body: JSON.stringify(body), headers: { "Idempotency-Key": crypto.randomUUID() } },
        session?.accessToken,
      ),
    onSuccess: (dinner) => {
      qc.invalidateQueries({ queryKey: ["dinners"] });
      qc.setQueryData(["dinners", dinner.id], dinner);
    },
  });
}

function useDinnerUpdate<TBody>(path: string) {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: TBody }) =>
      authFetch<Dinner>(`/api/v1/dinners/${id}/${path}`, { method: "PUT", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (dinner) => {
      qc.invalidateQueries({ queryKey: ["dinners"] });
      qc.setQueryData(["dinners", dinner.id], dinner);
    },
  });
}

export function useUpdateDinnerVenue() {
  return useDinnerUpdate<SetDinnerVenueRequest>("venue");
}

export function useUpdateDinnerSchedule() {
  return useDinnerUpdate<DinnerScheduleRequest>("schedule");
}

export function useUpdateDinnerCapacityPrice() {
  return useDinnerUpdate<SetDinnerCapacityPriceRequest>("capacity-price");
}

export function useUpdateDinnerPolicies() {
  return useDinnerUpdate<SetDinnerPoliciesRequest>("policies");
}

export function useDinnerAction() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, reason }: { id: string; action: DinnerAction; reason?: string }) =>
      authFetch<Dinner>(
        `/api/v1/dinners/${id}/${action}`,
        { method: "POST", body: action === "cancel" ? JSON.stringify({ reason: reason ?? "Cancelled by host" }) : undefined },
        session?.accessToken,
      ),
    onSuccess: (dinner) => {
      qc.invalidateQueries({ queryKey: ["dinners"] });
      qc.setQueryData(["dinners", dinner.id], dinner);
      qc.invalidateQueries({ queryKey: ["bookings"] });
    },
  });
}

export function usePublishDinner() {
  const action = useDinnerAction();
  return {
    ...action,
    mutateAsync: async (id: string) => action.mutateAsync({ id, action: "publish" }),
    mutate: (id: string, options?: Parameters<typeof action.mutate>[1]) => action.mutate({ id, action: "publish" }, options),
  };
}

export function useDinnerQuote(dinnerId: string | undefined, enabled: boolean) {
  const { session } = useSession();
  return useQuery({
    queryKey: ["dinners", dinnerId, "quote", 1],
    queryFn: async () =>
      authFetch<QuoteResponse>(
        `/api/v1/dinners/${dinnerId}/quotes`,
        { method: "POST", body: JSON.stringify({ slots: 1 }) },
        session?.accessToken,
      ),
    enabled: !!dinnerId && enabled,
  });
}

export function useHostBookings() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["bookings", "host"],
    queryFn: async () => listFrom<Booking>(await authFetch<{ items?: Booking[] }>("/api/v1/bookings/host", {}, session?.accessToken)),
  });
}

export function useDinnerBookings(dinnerId: string | undefined) {
  const { session } = useSession();
  return useQuery({
    queryKey: ["bookings", "dinner", dinnerId],
    queryFn: async () => listFrom<Booking>(await authFetch<{ items?: Booking[] }>(`/api/v1/dinners/${dinnerId}/bookings`, {}, session?.accessToken)),
    enabled: !!dinnerId,
  });
}

export function useBookingDecision() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, action, reason }: { id: string; action: BookingDecision; reason?: string }) => {
      const body: BookingDecisionRequest = reason ? { reason } : {};
      return authFetch<Booking>(`/api/v1/bookings/${id}/${action}`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bookings"] }),
  });
}

export function useRecordNoShow() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => authFetch<Booking>(`/api/v1/bookings/${id}/no-show`, { method: "POST" }, session?.accessToken),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["bookings"] }),
  });
}

export function useHostProfile() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["host", "me", "profile"],
    queryFn: async () => authFetch<HostProfile>("/api/v1/hosts/me/profile", {}, session?.accessToken),
    enabled: !!session,
  });
}

export function useSaveHostProfile() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (body: HostProfileRequest) =>
      authFetch<HostProfile>("/api/v1/hosts/me/profile", { method: "PUT", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["host", "me", "profile"] }),
  });
}
