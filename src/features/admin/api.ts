"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useSession } from "@/components/providers/session-provider";
import type { components } from "@/lib/api/schema";

export type AdminReasonRequest = components["schemas"]["AdminReasonRequest"];
export type AdminGrantRoleRequest = components["schemas"]["AdminGrantRoleRequest"];
export type AdminHostVerificationRequest = components["schemas"]["AdminHostVerificationRequest"];
export type AdminUserStatusResponse = components["schemas"]["AdminUserStatusResponse"];
export type AdminUserRolesResponse = components["schemas"]["AdminUserRolesResponse"];
export type AdminHostVerificationResponse = components["schemas"]["AdminHostVerificationResponse"];
export type AdminReviewStatusResponse = components["schemas"]["AdminReviewStatusResponse"];

export type AdminActionArg =
  | { kind: "suspend"; id: string; reason?: string }
  | { kind: "reinstate"; id: string; reason?: string }
  | { kind: "grant-admin"; id: string; reason?: string }
  | { kind: "verify-host"; id: string; reason?: string }
  | { kind: "revoke-host"; id: string; reason?: string }
  | { kind: "hide-review"; id: string; reason?: string }
  | { kind: "restore-review"; id: string; reason?: string };

type AdminActionResponse =
  | AdminUserStatusResponse
  | AdminUserRolesResponse
  | AdminHostVerificationResponse
  | AdminReviewStatusResponse;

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

function actionConfig(arg: AdminActionArg): { path: string; body?: AdminReasonRequest | AdminGrantRoleRequest | AdminHostVerificationRequest } {
  switch (arg.kind) {
    case "suspend":
      return { path: `/api/v1/admin/users/${arg.id}/suspend`, body: arg.reason ? { reason: arg.reason } : undefined };
    case "reinstate":
      return { path: `/api/v1/admin/users/${arg.id}/reinstate`, body: undefined };
    case "grant-admin":
      return { path: `/api/v1/admin/users/${arg.id}/grant-admin`, body: arg.reason ? { reason: arg.reason } : undefined };
    case "verify-host":
      return { path: `/api/v1/admin/hosts/${arg.id}/verify`, body: arg.reason ? { reason: arg.reason } : undefined };
    case "revoke-host":
      return { path: `/api/v1/admin/hosts/${arg.id}/revoke`, body: arg.reason ? { reason: arg.reason } : undefined };
    case "hide-review":
      return { path: `/api/v1/admin/reviews/${arg.id}/hide`, body: arg.reason ? { reason: arg.reason } : undefined };
    case "restore-review":
      return { path: `/api/v1/admin/reviews/${arg.id}/restore`, body: undefined };
  }
}

export function useAdminAction() {
  const { session } = useSession();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (arg: AdminActionArg) => {
      const { path, body } = actionConfig(arg);
      return authFetch<AdminActionResponse>(
        path,
        { method: "POST", ...(body ? { body: JSON.stringify(body) } : {}) },
        session?.accessToken,
      );
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["reviews"] });
      qc.invalidateQueries({ queryKey: ["ratings"] });
      qc.invalidateQueries({ queryKey: ["profiles"] });
    },
  });
}
