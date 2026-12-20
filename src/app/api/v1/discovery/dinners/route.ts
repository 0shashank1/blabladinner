import { NextResponse } from "next/server";
import { mockDinners } from "@/mocks/fixtures/dinners";
import { publishedDinnersAsSearchResults } from "@/mocks/host-store";

function num(v: string | null) {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export async function GET(request: Request) {
  const base = process.env.NEXT_PUBLIC_API_BASE_URL;
  const url = new URL(request.url);
  if (base && base !== "mock") {
    const upstream = await fetch(`${base.replace(/\/$/, "")}/api/v1/discovery/dinners${url.search}`, {
      headers: { Accept: "application/json" },
      cache: "no-store",
    });
    const data = await upstream.json().catch(() => null);
    return NextResponse.json(data, { status: upstream.status });
  }

  const lat = num(url.searchParams.get("lat"));
  const lng = num(url.searchParams.get("lng"));
  const radiusKm = num(url.searchParams.get("radiusKm")) ?? 10;
  const slots = num(url.searchParams.get("slots"));
  const dietary = (url.searchParams.get("dietary") || "").split(",").map((s) => s.trim()).filter(Boolean);
  const cuisine = (url.searchParams.get("cuisine") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
  const maxPrice = num(url.searchParams.get("maxPrice"));
  const minRating = num(url.searchParams.get("minRating"));

  if (lat == null || lng == null) {
    return NextResponse.json({ title: "lat and lng are required", status: 400 }, { status: 400 });
  }

  const hostResults = publishedDinnersAsSearchResults({ latitude: lat, longitude: lng });
  let results = [...mockDinners, ...hostResults].filter((d) => (d.distanceMeters ?? 0) <= radiusKm * 1000);
  if (slots) results = results.filter((d) => (d.availableSlots ?? 0) >= slots);
  if (dietary.length) results = results.filter((d) => dietary.every((tag) => (d.dietaryTags ?? []).includes(tag)));
  if (cuisine.length) results = results.filter((d) => (d.cuisineTags ?? []).some((t) => cuisine.includes(t.toLowerCase())));
  if (maxPrice != null) results = results.filter((d) => (d.pricePerSlot?.amount ?? 0) <= maxPrice);
  if (minRating != null) results = results.filter((d) => (d.dinnerRating?.average ?? 0) >= minRating);

  return NextResponse.json({
    query: { point: { lat, lng }, radiusKm, requiredSlots: slots ?? 1, sort: url.searchParams.get("sort") ?? "distance" },
    results,
    page: { limit: 20, nextCursor: null },
  });
}
