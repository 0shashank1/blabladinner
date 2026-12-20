import type { components } from "@/lib/api/schema";

export type Menu = components["schemas"]["MenuResponseV1"];
export type Dinner = components["schemas"]["DinnerResponse"];
export type HostDinner = Dinner & {
  address?: components["schemas"]["Address"];
  geoPoint?: components["schemas"]["GeoPoint"];
  accessNotes?: string;
  houseRules?: string[];
  dietaryTags?: string[];
  cuisineTags?: string[];
  cancellationReason?: string;
};

const g = globalThis as unknown as {
  __bbdMenus?: Menu[];
  __bbdHostDinners?: HostDinner[];
  __bbdHostProfile?: components["schemas"]["HostProfileResponse"] | null;
};
export const menuStore = g.__bbdMenus ?? (g.__bbdMenus = [
  {
    id: "menu-1111",
    hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    title: "Deccan home feast",
    description: "Hyderabadi classics",
    status: "ACTIVE",
    version: 1,
    sections: [
      { id: "sec-1", name: "Starters", courseType: "STARTER", displayOrder: 1, items: [{ id: "item-1", name: "Mirchi bajji", displayOrder: 1, dietaryTags: ["vegan"], allergens: [] }] },
      { id: "sec-2", name: "Mains", courseType: "MAIN", displayOrder: 2, items: [{ id: "item-3", name: "Chicken dum biryani", displayOrder: 1, dietaryTags: ["halal"], allergens: [] }] },
    ],
  },
]);
export const dinnerStore = g.__bbdHostDinners ?? (g.__bbdHostDinners = []);
export function getHostProfile() { return g.__bbdHostProfile ?? null; }
export function setHostProfile(p: components["schemas"]["HostProfileResponse"]) { g.__bbdHostProfile = p; return p; }

export function getMenu(id: string) { return menuStore.find((m) => m.id === id) ?? null; }
export function upsertMenu(menu: Menu) {
  const i = menuStore.findIndex((m) => m.id === menu.id);
  if (i >= 0) menuStore[i] = menu; else menuStore.unshift(menu);
  return menu;
}

export function getDinner(id: string) {
  return dinnerStore.find((d) => d.id === id) ?? null;
}

function distanceMeters(a: components["schemas"]["GeoPoint"], b: components["schemas"]["GeoPoint"]) {
  const toRad = (value: number) => (value * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLng = toRad(b.longitude - a.longitude);
  const lat1 = toRad(a.latitude);
  const lat2 = toRad(b.latitude);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return Math.round(6371000 * 2 * Math.asin(Math.sqrt(h)));
}

export function publishedDinnersAsSearchResults(point: components["schemas"]["GeoPoint"]): components["schemas"]["DinnerSearchResult"][] {
  const profile = getHostProfile();
  return dinnerStore
    .filter((dinner) => dinner.status === "PUBLISHED" && dinner.publicArea?.approximatePoint)
    .map((dinner) => ({
      dinnerId: dinner.id,
      title: dinner.title,
      distanceMeters: distanceMeters(point, dinner.publicArea!.approximatePoint),
      publicArea: dinner.publicArea,
      startAt: dinner.startAt,
      timeZone: dinner.timeZone,
      pricePerSlot: dinner.pricePerSlot,
      availableSlots: dinner.availableSlots,
      bookingMode: dinner.bookingPolicy?.mode,
      cuisineTags: dinner.cuisineTags,
      dietaryTags: dinner.dietaryTags,
      host: {
        hostId: dinner.hostId,
        displayName: profile?.displayName ?? "You",
        rating: profile?.rating,
        verified: true,
      },
      dinnerRating: { average: 0, count: 0 },
    }));
}

export function updateDinner(id: string, patch: Partial<HostDinner>) {
  const dinner = dinnerStore.find((d) => d.id === id);
  if (!dinner) return null;
  Object.assign(dinner, patch);
  dinner.version = (dinner.version ?? 1) + 1;
  return dinner;
}

function cloneMenuSections(sections: Menu["sections"] | undefined): Menu["sections"] {
  return (sections ?? []).map((section, si) => ({
    ...section,
    id: crypto.randomUUID(),
    displayOrder: section.displayOrder ?? si + 1,
    items: (section.items ?? []).map((item, ii) => ({
      ...item,
      id: crypto.randomUUID(),
      displayOrder: item.displayOrder ?? ii + 1,
      dietaryTags: [...(item.dietaryTags ?? [])],
      allergens: [...(item.allergens ?? [])],
    })),
  }));
}

export function cloneMenu(sourceId: string, title: string) {
  const source = getMenu(sourceId);
  if (!source) return null;
  const cloned: Menu = {
    ...source,
    id: crypto.randomUUID(),
    title,
    status: "DRAFT",
    version: 1,
    sections: cloneMenuSections(source.sections),
  };
  menuStore.unshift(cloned);
  return cloned;
}
