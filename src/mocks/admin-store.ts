import type { components } from "@/lib/api/schema";
import { MOCK_GUEST_ID } from "./profile-store";
import { getHostProfile, setHostProfile } from "./host-store";

export type AdminUserStatusResponse = components["schemas"]["AdminUserStatusResponse"];
export type AdminUserRolesResponse = components["schemas"]["AdminUserRolesResponse"];
export type AdminHostVerificationResponse = components["schemas"]["AdminHostVerificationResponse"];

type UserState = {
  status: AdminUserStatusResponse;
  roles: AdminUserRolesResponse;
};

const g = globalThis as unknown as { __bbdAdminUsers?: Map<string, UserState> };
const store = g.__bbdAdminUsers ?? new Map<string, UserState>();
g.__bbdAdminUsers = store;

function defaultState(userId: string): UserState {
  if (userId === MOCK_GUEST_ID) {
    return {
      status: { id: userId, status: "ACTIVE" },
      roles: { id: userId, roles: ["GUEST", "HOST"] },
    };
  }
  return {
    status: { id: userId, status: "ACTIVE" },
    roles: { id: userId, roles: ["GUEST"] },
  };
}

export function getUserState(userId: string): UserState {
  const existing = store.get(userId);
  if (existing) return existing;
  const created = defaultState(userId);
  store.set(userId, created);
  return created;
}

export function suspendUser(userId: string, reason?: string): AdminUserStatusResponse {
  void reason;
  const state = getUserState(userId);
  state.status = { id: userId, status: "SUSPENDED" };
  store.set(userId, state);
  return state.status;
}

export function reinstateUser(userId: string): AdminUserStatusResponse {
  const state = getUserState(userId);
  state.status = { id: userId, status: "ACTIVE" };
  store.set(userId, state);
  return state.status;
}

export function grantAdmin(userId: string, reason?: string): AdminUserRolesResponse {
  void reason;
  const state = getUserState(userId);
  const roles = new Set(state.roles.roles ?? []);
  roles.add("ADMIN");
  state.roles = { id: userId, roles: Array.from(roles) as AdminUserRolesResponse["roles"] };
  store.set(userId, state);
  return state.roles;
}

export function verifyHost(hostId: string, reason?: string): AdminHostVerificationResponse {
  void reason;
  const profile = getHostProfile();
  if (profile && profile.hostId === hostId) {
    setHostProfile({ ...profile, verificationStatus: "VERIFIED" });
  }
  return { id: hostId, verificationStatus: "VERIFIED" };
}

export function revokeHost(hostId: string, reason?: string): AdminHostVerificationResponse {
  void reason;
  const profile = getHostProfile();
  if (profile && profile.hostId === hostId) {
    setHostProfile({ ...profile, verificationStatus: "REVOKED" });
  }
  return { id: hostId, verificationStatus: "REVOKED" };
}

export function resetAdminStore() {
  store.clear();
}
