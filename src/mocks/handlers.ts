import { http, HttpResponse } from "msw";
import { mockDinners } from "./fixtures/dinners";
import { menuStore, dinnerStore } from "./host-store";
import { listBookings } from "./booking-store";

function num(v: string | null) {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

export const handlers = [
  http.get("*/api/v1/discovery/dinners", ({ request }) => {
    const url = new URL(request.url);
    const lat = num(url.searchParams.get("lat"));
    const lng = num(url.searchParams.get("lng"));
    const radiusKm = num(url.searchParams.get("radiusKm")) ?? 10;
    const slots = num(url.searchParams.get("slots"));
    const dietary = (url.searchParams.get("dietary") || "").split(",").map((s) => s.trim()).filter(Boolean);
    const cuisine = (url.searchParams.get("cuisine") || "").split(",").map((s) => s.trim().toLowerCase()).filter(Boolean);
    const maxPrice = num(url.searchParams.get("maxPrice"));
    const minRating = num(url.searchParams.get("minRating"));

    if (lat == null || lng == null) {
      return HttpResponse.json({ title: "lat and lng are required", status: 400 }, { status: 400 });
    }

    let results = mockDinners.filter((d) => (d.distanceMeters ?? 0) <= radiusKm * 1000);
    if (slots) results = results.filter((d) => (d.availableSlots ?? 0) >= slots);
    if (dietary.length) results = results.filter((d) => dietary.every((tag) => (d.dietaryTags ?? []).includes(tag)));
    if (cuisine.length) results = results.filter((d) => (d.cuisineTags ?? []).some((t) => cuisine.includes(t.toLowerCase())));
    if (maxPrice != null) results = results.filter((d) => (d.pricePerSlot?.amount ?? 0) <= maxPrice);
    if (minRating != null) results = results.filter((d) => (d.dinnerRating?.average ?? 0) >= minRating);

    return HttpResponse.json({
      query: { point: { lat, lng }, radiusKm, requiredSlots: slots ?? 1, sort: url.searchParams.get("sort") ?? "distance" },
      results,
      page: { limit: 20, nextCursor: null },
    });
  }),
  http.get("*/api/v1/menus", () => HttpResponse.json({ items: menuStore, page: { limit: 20, nextCursor: null } })),
  http.post("*/api/v1/menus", async ({ request }) => {
    const body = await request.json() as Record<string, unknown>;
    const sections = Array.isArray(body.sections) ? (body.sections as Record<string, unknown>[]) : [];
    const menu = {
      id: crypto.randomUUID(), hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", status: "DRAFT", version: 1, ...body,
      sections: sections.map((s, si) => {
        const items = Array.isArray(s.items) ? (s.items as Record<string, unknown>[]) : [];
        return { id: crypto.randomUUID(), displayOrder: si + 1, ...s, items: items.map((it, ii) => ({ id: crypto.randomUUID(), displayOrder: ii + 1, dietaryTags: [], allergens: [], ...it })) };
      }),
    };
    menuStore.unshift(menu as never);
    return HttpResponse.json(menu);
  }),
  http.post("*/api/v1/menus/:menuId/activate", ({ params }) => {
    const menu = menuStore.find((m) => m.id === params.menuId);
    if (!menu) return HttpResponse.json({ title: "Menu not found", status: 404 }, { status: 404 });
    menu.status = "ACTIVE"; return HttpResponse.json(menu);
  }),
  http.get("*/api/v1/dinners/mine", () => HttpResponse.json({ items: dinnerStore, page: { limit: 20, nextCursor: null } })),
  http.get("*/api/v1/bookings/host", () => HttpResponse.json({ items: listBookings(), page: { limit: 20, nextCursor: null } })),
];
