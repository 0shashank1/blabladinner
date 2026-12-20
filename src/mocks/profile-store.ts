import type { components } from "@/lib/api/schema";

export type GuestProfile = components["schemas"]["GuestProfileResponse"];
export type GuestProfileRequest = components["schemas"]["GuestProfileRequest"];
export type HostProfile = components["schemas"]["HostProfileResponse"];
export type HostProfileRequest = components["schemas"]["HostProfileRequest"];

const g = globalThis as unknown as { __bbdGuestProfile?: GuestProfile };

export const MOCK_GUEST_ID = "00000000-0000-0000-0000-000000000001";

function defaultGuestProfile(): GuestProfile {
  return {
    guestId: MOCK_GUEST_ID,
    displayName: "You",
    bio: "",
    dietaryPreferences: [],
    allergies: [],
    homeBase: { city: "Hyderabad", region: "Telangana", countryCode: "IN" },
    rating: { average: 4.8, count: 6 },
    reliabilityStats: { completedBookings: 6, lateCancellations: 0, noShows: 0 },
  };
}

function getStore(): GuestProfile {
  if (!g.__bbdGuestProfile) g.__bbdGuestProfile = defaultGuestProfile();
  return g.__bbdGuestProfile;
}

export function getGuestProfile(): GuestProfile {
  return getStore();
}

export function setGuestProfile(profile: GuestProfile): GuestProfile {
  g.__bbdGuestProfile = profile;
  return profile;
}

export function resetProfileStore() {
  g.__bbdGuestProfile = defaultGuestProfile();
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

export function normalizeStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .filter((v): v is string => typeof v === "string")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  if (typeof value === "string") {
    return value
      .split(",")
      .map((v) => v.trim())
      .filter(Boolean);
  }
  return [];
}

export function profileProblem(title: string, status = 400) {
  return { title, status, code: "VALIDATION_FAILED" as const };
}

export function normalizeGuestRequest(body: unknown): { data: GuestProfileRequest } | { error: { title: string; status: number; code: "VALIDATION_FAILED" } } {
  const b = asRecord(body);
  const homeBase = asRecord(b.homeBase);
  const city = typeof homeBase.city === "string" ? homeBase.city.trim() : "";
  const countryCode = typeof homeBase.countryCode === "string" ? homeBase.countryCode.trim() : "";
  if (!city || !countryCode) {
    return { error: profileProblem("homeBase.city and homeBase.countryCode are required") };
  }

  const data: GuestProfileRequest = {
    displayName: typeof b.displayName === "string" ? b.displayName : getStore().displayName,
    bio: typeof b.bio === "string" ? b.bio : undefined,
    dietaryPreferences: normalizeStringArray(b.dietaryPreferences),
    allergies: normalizeStringArray(b.allergies),
    homeBase: {
      city,
      region: typeof homeBase.region === "string" ? homeBase.region : undefined,
      countryCode,
    },
  };
  return { data };
}

export function defaultHostProfile(): HostProfile {
  return {
    hostId: MOCK_GUEST_ID,
    displayName: "You",
    verificationStatus: "UNVERIFIED",
    cuisines: [],
    languages: [],
  };
}

export function normalizeHostRequest(body: unknown): { data: HostProfileRequest } | { error: { title: string; status: number; code: "VALIDATION_FAILED" } } {
  const b = asRecord(body);
  const homeBaseRaw = b.homeBase;
  let homeBase: HostProfileRequest["homeBase"] | undefined;
  if (homeBaseRaw && typeof homeBaseRaw === "object") {
    const hb = asRecord(homeBaseRaw);
    const city = typeof hb.city === "string" ? hb.city.trim() : "";
    const countryCode = typeof hb.countryCode === "string" ? hb.countryCode.trim() : "";
    if (!city || !countryCode) {
      return { error: profileProblem("homeBase.city and homeBase.countryCode are required") };
    }
    homeBase = {
      city,
      region: typeof hb.region === "string" ? hb.region : undefined,
      countryCode,
    };
  }

  const data: HostProfileRequest = {
    displayName: typeof b.displayName === "string" ? b.displayName : "You",
    bio: typeof b.bio === "string" ? b.bio : undefined,
    cuisines: normalizeStringArray(b.cuisines),
    languages: normalizeStringArray(b.languages),
    homeBase,
  };
  return { data };
}
