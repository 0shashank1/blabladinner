"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import type { components } from "@/lib/api/schema";
import { createIdempotencyKey } from "@/lib/idempotency";

export type ReviewOpportunity = components["schemas"]["ReviewOpportunity"];
export type ReviewSlot = components["schemas"]["ReviewSlot"];
export type Review = components["schemas"]["ReviewResponse"];
export type RatingSummary = components["schemas"]["RatingSummaryResponse"];
export type SubmitReviewRequest = components["schemas"]["SubmitReviewRequest"];
export type EditReviewRequest = components["schemas"]["EditReviewRequest"];
export type ReplyToReviewRequest = components["schemas"]["ReplyToReviewRequest"];
export type ReportReviewRequest = components["schemas"]["ReportReviewRequest"];
export type ReportReviewResponse = components["schemas"]["ReportReviewResponse"];
export type ReviewOpportunityListResponse = components["schemas"]["ReviewOpportunityListResponse"];
export type ReviewListResponse = components["schemas"]["ReviewListResponse"];
export type RatingSummaryResponse = components["schemas"]["RatingSummaryResponse"];
export type ReviewSubjectType = components["schemas"]["ReviewSubjectType"];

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

export function useReviewOpportunities() {
  const { session } = useSession();
  return useQuery({
    queryKey: ["review-opportunities"],
    queryFn: async () =>
      authFetch<ReviewOpportunityListResponse>("/api/v1/me/review-opportunities", {}, session?.accessToken),
  });
}

export function useReviews(subjectType?: string, subjectId?: string, status?: string) {
  return useQuery({
    queryKey: ["reviews", { subjectType, subjectId, status }],
    queryFn: async () => {
      const params = new URLSearchParams();
      if (subjectType) params.set("subjectType", subjectType);
      if (subjectId) params.set("subjectId", subjectId);
      if (status) params.set("status", status);
      const qs = params.toString();
      return authFetch<ReviewListResponse>(`/api/v1/reviews${qs ? `?${qs}` : ""}`);
    },
    enabled: !!subjectType && !!subjectId,
  });
}

export function useRatingSummary(subjectType?: ReviewSubjectType, subjectId?: string) {
  return useQuery({
    queryKey: ["ratings", subjectType, subjectId],
    queryFn: async () => authFetch<RatingSummaryResponse>(`/api/v1/ratings/${subjectType}/${subjectId}`),
    enabled: !!subjectType && !!subjectId,
  });
}

export function useSubmitReview() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ body, idempotencyKey }: { body: SubmitReviewRequest; idempotencyKey?: string }) =>
      authFetch<Review>(
        "/api/v1/reviews",
        {
          method: "POST",
          body: JSON.stringify(body),
          headers: { "Idempotency-Key": idempotencyKey ?? createIdempotencyKey() },
        },
        session?.accessToken,
      ),
    onSuccess: (review) => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["review-opportunities"] });
      qc.invalidateQueries({ queryKey: ["ratings", review.subject?.type, review.subject?.id] });
    },
  });
}

export function useEditReview() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: EditReviewRequest }) =>
      authFetch<Review>(`/api/v1/reviews/${id}`, { method: "PUT", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (review) => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["review-opportunities"] });
      qc.invalidateQueries({ queryKey: ["ratings", review.subject?.type, review.subject?.id] });
    },
  });
}

export function useReplyToReview() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: ReplyToReviewRequest }) =>
      authFetch<Review>(`/api/v1/reviews/${id}/reply`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: (review) => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["ratings", review.subject?.type, review.subject?.id] });
    },
  });
}

export function useReportReview() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, body }: { id: string; body: ReportReviewRequest }) =>
      authFetch<ReportReviewResponse>(`/api/v1/reviews/${id}/report`, { method: "POST", body: JSON.stringify(body) }, session?.accessToken),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
    },
  });
}
