import { http, HttpResponse } from "msw";
import { mockDinners } from "./fixtures/dinners";
import {
  cloneMenu,
  dinnerStore,
  getDinner,
  getHostProfile,
  getMenu,
  menuStore,
  publishedDinnersAsSearchResults,
  setHostProfile,
  updateDinner,
  upsertMenu,
} from "./host-store";
import { getBooking, listBookings, saveBooking } from "./booking-store";
import { addReply, editReview, getReview, listMyReviewOpportunities, listReviews, ratingSummary, reportReview, submitReview, hideReview, restoreReview } from "./review-store";
import { getGuestProfile, normalizeGuestRequest, normalizeHostRequest, setGuestProfile } from "./profile-store";
import { grantAdmin, reinstateUser, revokeHost, suspendUser, verifyHost } from "./admin-store";
import type { components } from "@/lib/api/schema";

type Menu = components["schemas"]["MenuResponseV1"];
type MenuSection = NonNullable<Menu["sections"]>[number];
type MenuItem = NonNullable<MenuSection["items"]>[number];
type Booking = components["schemas"]["BookingResponse"];
type GeoPoint = components["schemas"]["GeoPoint"];

function num(v: string | null) {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : {};
}

function records(value: unknown): Record<string, unknown>[] {
  return Array.isArray(value) ? value.map(record) : [];
}

function problem(title: string, status = 400) {
  return HttpResponse.json({ title, status }, { status });
}

function defaultProfile(): components["schemas"]["HostProfileResponse"] {
  return {
    hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    displayName: "You",
    verificationStatus: "UNVERIFIED",
    cuisines: [],
    languages: [],
  };
}

function quoteFor(dinner: NonNullable<ReturnType<typeof getDinner>>, slots: number) {
  const price = dinner.pricePerSlot;
  if (!price) return null;
  const subtotal = price.amount * slots;
  const platformFee = Math.round(subtotal * 0.1);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + platformFee + tax;
  const now = Date.now();
  return {
    quoteId: `quote-${dinner.id}-${slots}`,
    dinnerId: dinner.id,
    slots,
    availability: {
      availableSlots: dinner.availableSlots ?? 0,
      bookable: (dinner.availableSlots ?? 0) >= slots,
      reason: (dinner.availableSlots ?? 0) >= slots ? null : "SOLD_OUT",
    },
    pricingVersion: dinner.pricingVersion ?? 1,
    bill: {
      currency: price.currency,
      lines: [
        { code: "SEAT", description: `${slots} seat${slots === 1 ? "" : "s"}`, quantity: slots, unitAmount: price, rate: null, amount: { ...price, amount: subtotal } },
        { code: "PLATFORM_FEE", description: "Service fee", quantity: 1, unitAmount: { ...price, amount: platformFee }, rate: null, amount: { ...price, amount: platformFee } },
        { code: "TAX", description: "Taxes", quantity: 1, unitAmount: { ...price, amount: tax }, rate: null, amount: { ...price, amount: tax } },
        { code: "TOTAL", description: "Total", quantity: 1, unitAmount: { ...price, amount: total }, rate: null, amount: { ...price, amount: total } },
      ],
      subtotal: { ...price, amount: subtotal },
      platformFee: { ...price, amount: platformFee },
      tax: { ...price, amount: tax },
      total: { ...price, amount: total },
      paymentMode: "PAY_ON_ARRIVAL",
    },
    cancellationPolicy: dinner.cancellationPolicy,
    issuedAt: new Date(now).toISOString(),
    validUntil: new Date(now + 15 * 60_000).toISOString(),
  };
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

    if (lat == null || lng == null) return problem("lat and lng are required");

    let results = [...mockDinners, ...publishedDinnersAsSearchResults({ latitude: lat, longitude: lng })]
      .filter((d) => (d.distanceMeters ?? 0) <= radiusKm * 1000);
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
    const body = record(await request.json().catch(() => ({})));
    const sections = records(body.sections).map((section, si) => ({
      id: crypto.randomUUID(),
      displayOrder: si + 1,
      ...section,
      items: records(section.items).map((item, ii) => ({ id: crypto.randomUUID(), displayOrder: ii + 1, dietaryTags: [], allergens: [], ...item })),
    }));
    const menu = {
      id: crypto.randomUUID(),
      hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      status: "DRAFT",
      version: 1,
      ...body,
      sections,
    } as Menu;
    menuStore.unshift(menu);
    return HttpResponse.json(menu);
  }),
  http.get("*/api/v1/menus/:menuId", ({ params }) => {
    const menu = getMenu(String(params.menuId));
    return menu ? HttpResponse.json(menu) : problem("Menu not found", 404);
  }),
  http.post("*/api/v1/menus/:menuId/activate", ({ params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    menu.status = "ACTIVE";
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.post("*/api/v1/menus/:menuId/archive", ({ params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    menu.status = "ARCHIVED";
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.post("*/api/v1/menus/:menuId/clone", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    if (typeof body.title !== "string" || !body.title.trim()) return problem("title is required");
    const menu = cloneMenu(String(params.menuId), body.title.trim());
    return menu ? HttpResponse.json(menu) : problem("Menu not found", 404);
  }),
  http.post("*/api/v1/menus/:menuId/sections", async ({ request, params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    const body = record(await request.json().catch(() => ({})));
    const sections = [...(menu.sections ?? [])];
    sections.push({ id: crypto.randomUUID(), displayOrder: sections.length + 1, items: [], ...body } as NonNullable<Menu["sections"]>[number]);
    menu.sections = sections;
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.put("*/api/v1/menus/:menuId/sections/:sectionId", async ({ request, params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    const body = record(await request.json().catch(() => ({})));
    menu.sections = (menu.sections ?? []).map((section) => section.id === String(params.sectionId) ? { ...section, ...body } : section);
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.delete("*/api/v1/menus/:menuId/sections/:sectionId", ({ params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    menu.sections = (menu.sections ?? []).filter((section) => section.id !== String(params.sectionId));
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.post("*/api/v1/menus/:menuId/sections/:sectionId/items", async ({ request, params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    const body = record(await request.json().catch(() => ({})));
    menu.sections = (menu.sections ?? []).map((section) => {
      if (section.id !== String(params.sectionId)) return section;
      const items = [...(section.items ?? [])];
      items.push({ id: crypto.randomUUID(), displayOrder: items.length + 1, dietaryTags: [], allergens: [], ...body } as NonNullable<NonNullable<Menu["sections"]>[number]["items"]>[number]);
      return { ...section, items };
    });
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.put("*/api/v1/menus/:menuId/sections/:sectionId/items/:itemId", async ({ request, params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    const body = record(await request.json().catch(() => ({})));
    menu.sections = (menu.sections ?? []).map((section) => section.id === String(params.sectionId)
      ? { ...section, items: (section.items ?? []).map((item) => item.id === String(params.itemId) ? { ...item, ...body } : item) }
      : section);
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.delete("*/api/v1/menus/:menuId/sections/:sectionId/items/:itemId", ({ params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    menu.sections = (menu.sections ?? []).map((section) => section.id === String(params.sectionId)
      ? { ...section, items: (section.items ?? []).filter((item) => item.id !== String(params.itemId)) }
      : section);
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),
  http.post("*/api/v1/menus/:menuId/reorder", async ({ request, params }) => {
    const menu = getMenu(String(params.menuId));
    if (!menu) return problem("Menu not found", 404);
    const body = record(await request.json().catch(() => ({})));
    const order = records(body.sections);
    if (order.length) {
      menu.sections = order.map((entry, index) => {
        const section = (menu.sections ?? []).find((s) => s.id === entry.sectionId);
        if (!section) return null;
        const itemOrder = records(entry.items);
        const items = itemOrder.length
          ? itemOrder.map((itemEntry, itemIndex) => {
            const item = (section.items ?? []).find((i) => i.id === itemEntry.itemId);
            return item ? { ...item, displayOrder: itemIndex + 1 } : null;
          }).filter(Boolean) as MenuItem[]
          : section.items;
        return { ...section, displayOrder: index + 1, items };
      }).filter(Boolean) as MenuSection[];
    }
    upsertMenu(menu);
    return HttpResponse.json(menu);
  }),

  http.get("*/api/v1/hosts/me/profile", () => HttpResponse.json(getHostProfile() ?? defaultProfile())),
  http.put("*/api/v1/hosts/me/profile", async ({ request }) => {
    const body = record(await request.json().catch(() => ({})));
    return HttpResponse.json(setHostProfile({ ...defaultProfile(), ...body }));
  }),

  http.get("*/api/v1/me/guest-profile", () => HttpResponse.json(getGuestProfile())),
  http.put("*/api/v1/me/guest-profile", async ({ request }) => {
    const normalized = normalizeGuestRequest(await request.json().catch(() => ({})));
    if ("error" in normalized) return problem(normalized.error.title, normalized.error.status);
    const current = getGuestProfile();
    return HttpResponse.json(setGuestProfile({ ...current, ...normalized.data, guestId: current.guestId, rating: current.rating, reliabilityStats: current.reliabilityStats }));
  }),
  http.get("*/api/v1/me/host-profile", () => HttpResponse.json(getHostProfile() ?? defaultProfile())),
  http.put("*/api/v1/me/host-profile", async ({ request }) => {
    const normalized = normalizeHostRequest(await request.json().catch(() => ({})));
    if ("error" in normalized) return problem(normalized.error.title, normalized.error.status);
    const current = getHostProfile() ?? defaultProfile();
    return HttpResponse.json(setHostProfile({ ...current, ...normalized.data, hostId: current.hostId, rating: current.rating, verificationStatus: current.verificationStatus }));
  }),

  http.post("*/api/v1/admin/users/:id/suspend", async ({ params }) => HttpResponse.json(suspendUser(String(params.id)))),
  http.post("*/api/v1/admin/users/:id/reinstate", ({ params }) => HttpResponse.json(reinstateUser(String(params.id)))),
  http.post("*/api/v1/admin/users/:id/grant-admin", ({ params }) => HttpResponse.json(grantAdmin(String(params.id)))),
  http.post("*/api/v1/admin/hosts/:id/verify", ({ params }) => HttpResponse.json(verifyHost(String(params.id)))),
  http.post("*/api/v1/admin/hosts/:id/revoke", ({ params }) => HttpResponse.json(revokeHost(String(params.id)))),
  http.post("*/api/v1/admin/reviews/:id/hide", ({ params }) => {
    const res = hideReview(String(params.id));
    return res ? HttpResponse.json(res) : problem("Review not found", 404);
  }),
  http.post("*/api/v1/admin/reviews/:id/restore", ({ params }) => {
    const res = restoreReview(String(params.id));
    return res ? HttpResponse.json(res) : problem("Review not found", 404);
  }),

  http.post("*/api/v1/dinners", async ({ request }) => {
    const body = record(await request.json().catch(() => ({})));
    const schedule = record(body.schedule);
    const capacity = record(body.capacity);
    const dinner = {
      id: crypto.randomUUID(),
      hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      status: "DRAFT",
      version: 1,
      title: body.title,
      description: body.description,
      menuId: body.menuId,
      startAt: schedule.startAt,
      endAt: schedule.endAt,
      timeZone: schedule.timeZone,
      bookingClosesAt: schedule.bookingClosesAt,
      capacity,
      availableSlots: capacity.totalSlots,
      pricePerSlot: body.pricePerSlot,
      pricingVersion: 1,
      bookingPolicy: body.bookingPolicy,
      cancellationPolicy: body.cancellationPolicy,
      address: body.address as components["schemas"]["Address"],
      geoPoint: body.geoPoint as GeoPoint,
      accessNotes: typeof body.accessNotes === "string" ? body.accessNotes : undefined,
      houseRules: body.houseRules as string[],
      dietaryTags: body.dietaryTags as string[],
      cuisineTags: body.cuisineTags as string[],
      publicArea: body.publicArea as components["schemas"]["PublicArea"],
    } as NonNullable<ReturnType<typeof getDinner>>;
    dinnerStore.unshift(dinner);
    return HttpResponse.json(dinner);
  }),
  http.get("*/api/v1/dinners/mine", () => HttpResponse.json({ items: dinnerStore, page: { limit: 20, nextCursor: null } })),
  http.get("*/api/v1/dinners/:id/bookings", ({ params }) => {
    const items = listBookings().filter((booking) => booking.dinnerId === String(params.id));
    return HttpResponse.json({ items, page: { limit: 20, nextCursor: null } });
  }),
  http.post("*/api/v1/dinners/:id/quotes", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    const dinner = getDinner(String(params.id));
    if (!dinner) return problem("Dinner not found", 404);
    const slots = typeof body.slots === "number" ? body.slots : 1;
    const quote = quoteFor(dinner, slots);
    return quote ? HttpResponse.json(quote) : problem("Price is not set");
  }),
  http.put("*/api/v1/dinners/:id/venue", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    const dinner = updateDinner(String(params.id), {
      address: body.address as components["schemas"]["Address"],
      geoPoint: body.geoPoint as GeoPoint,
      publicArea: body.publicArea as components["schemas"]["PublicArea"],
      accessNotes: typeof body.accessNotes === "string" ? body.accessNotes : undefined,
    });
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),
  http.put("*/api/v1/dinners/:id/schedule", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    const dinner = updateDinner(String(params.id), {
      startAt: body.startAt as string,
      endAt: body.endAt as string,
      timeZone: body.timeZone as string,
      bookingClosesAt: body.bookingClosesAt as string,
    });
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),
  http.put("*/api/v1/dinners/:id/capacity-price", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    const dinner = getDinner(String(params.id));
    if (!dinner) return problem("Dinner not found", 404);
    const price = body.pricePerSlot as components["schemas"]["Money"];
    const pricingChanged = JSON.stringify(dinner.pricePerSlot) !== JSON.stringify(price);
    const updated = updateDinner(String(params.id), {
      capacity: {
        totalSlots: body.totalSlots as number,
        minSlotsPerBooking: body.minSlotsPerBooking as number,
        maxSlotsPerBooking: body.maxSlotsPerBooking as number,
      },
      availableSlots: body.totalSlots as number,
      pricePerSlot: price,
      pricingVersion: pricingChanged ? (dinner.pricingVersion ?? 1) + 1 : (dinner.pricingVersion ?? 1),
    });
    return HttpResponse.json(updated);
  }),
  http.put("*/api/v1/dinners/:id/policies", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    const dinner = getDinner(String(params.id));
    if (!dinner) return problem("Dinner not found", 404);
    const updated = updateDinner(String(params.id), {
      bookingPolicy: (body.bookingPolicy as components["schemas"]["BookingPolicy"]) ?? dinner.bookingPolicy,
      cancellationPolicy: (body.cancellationPolicy as components["schemas"]["CancellationPolicy"]) ?? dinner.cancellationPolicy,
      houseRules: (body.houseRules as string[]) ?? dinner.houseRules,
      dietaryTags: (body.dietaryTags as string[]) ?? dinner.dietaryTags,
      cuisineTags: (body.cuisineTags as string[]) ?? dinner.cuisineTags,
    });
    return HttpResponse.json(updated);
  }),
  http.post("*/api/v1/dinners/:id/publish", ({ params }) => {
    const dinner = updateDinner(String(params.id), { status: "PUBLISHED" });
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),
  http.post("*/api/v1/dinners/:id/close-booking", ({ params }) => {
    const dinner = updateDinner(String(params.id), { status: "BOOKING_CLOSED" });
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),
  http.post("*/api/v1/dinners/:id/reopen-booking", ({ params }) => {
    const dinner = updateDinner(String(params.id), { status: "PUBLISHED" });
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),
  http.post("*/api/v1/dinners/:id/complete", ({ params }) => {
    const dinner = updateDinner(String(params.id), { status: "COMPLETED" });
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),
  http.post("*/api/v1/dinners/:id/cancel", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    const dinner = updateDinner(String(params.id), { status: "CANCELLED", cancellationReason: typeof body.reason === "string" ? body.reason : undefined });
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),
  http.get("*/api/v1/dinners/:id", ({ params }) => {
    const dinner = getDinner(String(params.id));
    return dinner ? HttpResponse.json(dinner) : problem("Dinner not found", 404);
  }),

  http.get("*/api/v1/bookings/host", () => HttpResponse.json({ items: listBookings(), page: { limit: 20, nextCursor: null } })),
  http.post("*/api/v1/bookings/:id/approve", async ({ request, params }) => {
    const booking = getBooking(String(params.id));
    if (!booking) return problem("Booking not found", 404);
    const body = record(await request.json().catch(() => ({})));
    booking.status = "CONFIRMED";
    booking.decision = { decidedAt: new Date().toISOString(), decidedBy: "host", reason: typeof body.reason === "string" ? body.reason : null };
    saveBooking(booking);
    return HttpResponse.json(booking);
  }),
  http.post("*/api/v1/bookings/:id/reject", async ({ request, params }) => {
    const booking = getBooking(String(params.id));
    if (!booking) return problem("Booking not found", 404);
    const body = record(await request.json().catch(() => ({})));
    booking.status = "REJECTED";
    booking.decision = { decidedAt: new Date().toISOString(), decidedBy: "host", reason: typeof body.reason === "string" ? body.reason : null };
    saveBooking(booking);
    return HttpResponse.json(booking);
  }),
  http.post("*/api/v1/bookings/:id/no-show", ({ params }) => {
    const booking = getBooking(String(params.id));
    if (!booking) return problem("Booking not found", 404);
    booking.status = "NO_SHOW";
    saveBooking(booking as Booking);
    return HttpResponse.json(booking);
  }),

  http.get("*/api/v1/me/review-opportunities", () => {
    return HttpResponse.json({ items: listMyReviewOpportunities() });
  }),

  http.get("*/api/v1/reviews", ({ request }) => {
    const url = new URL(request.url);
    const subjectType = url.searchParams.get("subjectType");
    const subjectId = url.searchParams.get("subjectId");
    const status = url.searchParams.get("status");
    return HttpResponse.json({ items: listReviews(subjectType, subjectId, status), page: { limit: 20, nextCursor: null } });
  }),

  http.post("*/api/v1/reviews", async ({ request }) => {
    const body = record(await request.json().catch(() => ({})));
    const subject = record(body.subject);
    if (typeof body.bookingId !== "string" || typeof subject.type !== "string" || typeof subject.id !== "string" || typeof body.overall !== "number" || typeof body.body !== "string") {
      return problem("Invalid review payload");
    }
    if (body.overall < 1 || body.overall > 5) return problem("Overall score must be between 1 and 5");
    if (body.body.length > 2000) return problem("Review body must be 2000 characters or fewer");

    const result = submitReview({
      bookingId: body.bookingId,
      ...(typeof body.slotId === "string" ? { slotId: body.slotId } : {}),
      subject: { type: subject.type as components["schemas"]["ReviewSubjectType"], id: subject.id },
      overall: body.overall,
      ...(Array.isArray(body.criteria) ? { criteria: body.criteria as components["schemas"]["CriterionScore"][] } : {}),
      ...(typeof body.title === "string" ? { title: body.title } : {}),
      body: body.body,
    });
    if ("error" in result) {
      return HttpResponse.json({ title: result.error.title, status: result.error.status, code: result.error.code }, { status: result.error.status });
    }
    return HttpResponse.json(result, { status: 201 });
  }),

  http.get("*/api/v1/reviews/:id", ({ params }) => {
    const review = getReview(String(params.id));
    return review ? HttpResponse.json(review) : problem("Review not found", 404);
  }),

  http.put("*/api/v1/reviews/:id", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    if (typeof body.overall !== "number" || typeof body.body !== "string") return problem("Invalid review payload");
    if (body.overall < 1 || body.overall > 5) return problem("Overall score must be between 1 and 5");
    if (body.body.length > 2000) return problem("Review body must be 2000 characters or fewer");
    const review = editReview(String(params.id), {
      overall: body.overall,
      ...(Array.isArray(body.criteria) ? { criteria: body.criteria as components["schemas"]["CriterionScore"][] } : {}),
      ...(typeof body.title === "string" ? { title: body.title } : {}),
      body: body.body,
    });
    return review ? HttpResponse.json(review) : problem("Review not found", 404);
  }),

  http.post("*/api/v1/reviews/:id/reply", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    if (typeof body.body !== "string" || !body.body.trim()) return problem("Reply body is required");
    if (body.body.length > 2000) return problem("Reply body must be 2000 characters or fewer");
    const review = addReply(String(params.id), body.body);
    return review ? HttpResponse.json(review) : problem("Review not found", 404);
  }),

  http.post("*/api/v1/reviews/:id/report", async ({ request, params }) => {
    const body = record(await request.json().catch(() => ({})));
    if (typeof body.reason !== "string" || !body.reason.trim()) return problem("Report reason is required");
    const result = reportReview(String(params.id), body.reason);
    return result ? HttpResponse.json(result) : problem("Review not found", 404);
  }),

  http.get("*/api/v1/ratings/:subjectType/:subjectId", ({ params }) => {
    const subjectType = String(params.subjectType);
    if (subjectType !== "DINNER" && subjectType !== "HOST" && subjectType !== "MENU" && subjectType !== "GUEST") {
      return problem("Invalid subject type");
    }
    return HttpResponse.json(ratingSummary(subjectType, String(params.subjectId)));
  }),
];

