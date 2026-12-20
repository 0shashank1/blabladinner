export type GeoPoint = { lat: number; lng: number };
export type GeocodeResult = GeoPoint & { label: string };

export async function geocode(query: string): Promise<GeocodeResult[]> {
  const q = query.trim();
  if (!q) return [];
  const base = process.env.NEXT_PUBLIC_GEOCODER_URL ?? "https://photon.komoot.io";
  const url = new URL(`${base.replace(/\/$/, "")}/api/`);
  url.searchParams.set("q", q);
  url.searchParams.set("limit", "5");
  const res = await fetch(url.toString(), { headers: { Accept: "application/json" } });
  if (!res.ok) return [];
  const data = (await res.json()) as { features?: Array<{ geometry: { coordinates: [number, number] }; properties?: Record<string, string> }> };
  return (data.features ?? []).map((f) => {
    const p = f.properties ?? {};
    const label = [p.name, p.city, p.state, p.country].filter(Boolean).join(", ");
    return { lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0], label: label || q };
  });
}
