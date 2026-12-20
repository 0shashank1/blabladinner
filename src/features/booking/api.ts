"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import { createIdempotencyKey } from "@/lib/idempotency";
import type { components } from "@/lib/api/schema";

type RequestBooking = components["schemas"]["RequestBookingRequest"];
type Booking = components["schemas"]["BookingResponse"];

async function authFetch(input: string, init: RequestInit, token?: string | null) {
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  headers.set("Accept", "application/json");
  if (init.body && !headers.has("Content-Type")) headers.set("Content-Type", "application/json");
  const res = await fetch(input, { ...init, headers });
  const data = await res.json().catch(() => null);
  if (!res.ok) throw data ?? { title: "Request failed", status: res.status };
  return data;
}

export function useCreateBooking() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ body, idempotencyKey }: { body: RequestBooking; idempotencyKey: string }) => {
      return (await authFetch("/api/v1/bookings", { method: "POST", body: JSON.stringify(body), headers: { "Idempotency-Key": idempotencyKey } }, session?.accessToken)) as Booking;
    },
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      if (booking?.id) qc.setQueryData(["bookings", booking.id], booking);
    },
  });
}

export function useBooking(bookingId: string | undefined) {
  const { session } = useSession();
  return useQuery({
    queryKey: ["bookings", bookingId],
    enabled: !!bookingId,
    queryFn: async () => (await authFetch(`/api/v1/bookings/${bookingId}`, {}, session?.accessToken)) as Booking,
    refetchInterval: (query) => {
      const status = (query.state.data as Booking | undefined)?.status;
      if (!status || status === "REQUESTED") return 2000;
      return false;
    },
  });
}

export function useMyBookings() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["bookings", "mine"],
    enabled: !!session,
    queryFn: async () => {
      const data = await authFetch("/api/v1/bookings", {}, session?.accessToken);
      return (data?.items ?? []) as Booking[];
    },
  });
}

export function useCancelBooking() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ bookingId, reason }: { bookingId: string; reason?: string }) =>
      (await authFetch(`/api/v1/bookings/${bookingId}/cancel`, { method: "POST", body: JSON.stringify({ reason }) }, session?.accessToken)) as Booking,
    onSuccess: (booking) => {
      qc.invalidateQueries({ queryKey: ["bookings"] });
      if (booking?.id) qc.setQueryData(["bookings", booking.id], booking);
    },
  });
}

export { createIdempotencyKey };
