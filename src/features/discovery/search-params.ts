export type SearchFilters = {
  where?: string;
  lat?: number;
  lng?: number;
  radiusKm: number;
  from?: string;
  to?: string;
  seats?: number;
  maxPrice?: number;
  dietary: string[];
  cuisine: string[];
  minRating?: number;
  sort: "distance" | "startAt";
};

export const defaultFilters: SearchFilters = {
  radiusKm: 10,
  dietary: [],
  cuisine: [],
  sort: "distance",
};

function num(v: string | null): number | undefined {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function list(v: string | null): string[] {
  if (!v) return [];
  return v.split(",").map((s) => s.trim()).filter(Boolean);
}

export function parseSearchParams(sp: URLSearchParams): SearchFilters {
  const lat = num(sp.get("lat"));
  const lng = num(sp.get("lng"));
  const seats = num(sp.get("seats"));
  const radiusKm = num(sp.get("radiusKm")) ?? 10;
  const maxPrice = num(sp.get("maxPrice"));
  const minRating = num(sp.get("minRating"));
  const sort = sp.get("sort") === "startAt" ? "startAt" : "distance";
  return {
    where: sp.get("where") || undefined,
    lat,
    lng,
    radiusKm: Math.min(50, Math.max(1, radiusKm)),
    from: sp.get("from") || undefined,
    to: sp.get("to") || undefined,
    seats: seats ? Math.min(30, Math.max(1, Math.round(seats))) : undefined,
    maxPrice: maxPrice != null ? Math.max(0, Math.round(maxPrice)) : undefined,
    dietary: list(sp.get("dietary")),
    cuisine: list(sp.get("cuisine")),
    minRating: minRating != null ? Math.min(5, Math.max(1, minRating)) : undefined,
    sort,
  };
}

export function toSearchParams(filters: SearchFilters): URLSearchParams {
  const sp = new URLSearchParams();
  if (filters.where) sp.set("where", filters.where);
  if (filters.lat != null) sp.set("lat", String(filters.lat));
  if (filters.lng != null) sp.set("lng", String(filters.lng));
  if (filters.radiusKm !== 10) sp.set("radiusKm", String(filters.radiusKm));
  if (filters.from) sp.set("from", filters.from);
  if (filters.to) sp.set("to", filters.to);
  if (filters.seats != null) sp.set("seats", String(filters.seats));
  if (filters.maxPrice != null) sp.set("maxPrice", String(filters.maxPrice));
  if (filters.dietary.length) sp.set("dietary", filters.dietary.join(","));
  if (filters.cuisine.length) sp.set("cuisine", filters.cuisine.join(","));
  if (filters.minRating != null) sp.set("minRating", String(filters.minRating));
  if (filters.sort !== "distance") sp.set("sort", filters.sort);
  return sp;
}

export function hasLocation(filters: SearchFilters): filters is SearchFilters & { lat: number; lng: number } {
  return typeof filters.lat === "number" && typeof filters.lng === "number";
}

export function toApiSearchParams(filters: SearchFilters & { lat: number; lng: number }) {
  return {
    lat: filters.lat,
    lng: filters.lng,
    radiusKm: filters.radiusKm,
    from: filters.from,
    to: filters.to,
    slots: filters.seats,
    maxPrice: filters.maxPrice,
    dietary: filters.dietary.length ? filters.dietary.join(",") : undefined,
    minRating: filters.minRating,
    sort: filters.sort,
  };
}
