import type { components } from "@/lib/api/schema";
import { mockDinners } from "./dinners";

type DinnerDetails = components["schemas"]["DinnerDetailsResponse"];
type Menu = components["schemas"]["MenuResponseV1"];

export const mockMenus: Record<string, Menu> = {
  "menu-1111": {
    id: "menu-1111",
    hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    title: "Deccan home feast",
    status: "ACTIVE",
    sections: [
      {
        id: "sec-1",
        name: "Starters",
        courseType: "STARTER",
        displayOrder: 1,
        items: [
          { id: "item-1", name: "Mirchi bajji", description: "Green chillies in gram-flour batter", dietaryTags: ["vegan", "gluten_free"], allergens: ["sesame"], spiceLevel: "MEDIUM" },
          { id: "item-2", name: "Dahi ke kabab", description: "Yogurt and spice patties", dietaryTags: ["vegetarian"], allergens: ["milk", "gluten"], spiceLevel: "MILD" },
        ],
      },
      {
        id: "sec-2",
        name: "Mains",
        courseType: "MAIN",
        displayOrder: 2,
        items: [
          { id: "item-3", name: "Chicken dum biryani", description: "Slow-cooked basmati rice and chicken", dietaryTags: ["halal"], allergens: [], spiceLevel: "MEDIUM" },
          { id: "item-4", name: "Bagara baingan", description: "Eggplant in peanut-sesame gravy", dietaryTags: ["vegan", "gluten_free"], allergens: ["peanuts", "sesame"], spiceLevel: "MILD" },
        ],
      },
      {
        id: "sec-3",
        name: "Dessert",
        courseType: "DESSERT",
        displayOrder: 3,
        items: [
          { id: "item-5", name: "Double ka meetha", description: "Hyderabadi bread pudding", dietaryTags: ["vegetarian"], allergens: ["milk", "gluten"], spiceLevel: "NONE" },
        ],
      },
    ],
  },
  "menu-2222": {
    id: "menu-2222",
    hostId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    title: "Andhra vegetarian supper",
    status: "ACTIVE",
    sections: [
      { id: "sec-21", name: "Mains", courseType: "MAIN", displayOrder: 1, items: [
        { id: "item-21", name: "Gutti vankaya", description: "Stuffed eggplant curry", dietaryTags: ["vegan", "gluten_free"], allergens: ["peanuts"], spiceLevel: "MEDIUM" },
        { id: "item-22", name: "Tomato pappu", description: "Lentils with tomato and tempering", dietaryTags: ["vegan", "gluten_free"], allergens: [], spiceLevel: "MILD" },
      ]},
    ],
  },
  "menu-3333": {
    id: "menu-3333",
    hostId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    title: "Millet comfort bowls",
    status: "ACTIVE",
    sections: [
      { id: "sec-31", name: "Mains", courseType: "MAIN", displayOrder: 1, items: [
        { id: "item-31", name: "Foxtail millet khichdi", description: "Millet, lentils and vegetables", dietaryTags: ["vegan", "gluten_free"], allergens: [], spiceLevel: "MILD" },
      ]},
    ],
  },
};

const details: DinnerDetails[] = [
  {
    ...mockDinners[0],
    description: "A relaxed Sunday lunch with classic Hyderabadi dishes, cooked at home and served family-style.",
    endAt: "2026-12-27T16:00:00Z",
    bookingClosesAt: "2026-12-27T08:00:00Z",
    capacity: { totalSlots: 8, minSlotsPerBooking: 1, maxSlotsPerBooking: 6 },
    pricingVersion: 3,
    cancellationPolicy: { type: "MODERATE", freeCancellationHoursBeforeStart: 24 },
    hostId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    menuId: "menu-1111",
    rating: { average: 4.8, count: 9 },
  },
  {
    ...mockDinners[1],
    description: "Seasonal Andhra vegetarian dishes with bold flavours and plenty of options for plant-based guests.",
    endAt: "2026-12-28T17:00:00Z",
    bookingClosesAt: "2026-12-28T09:00:00Z",
    capacity: { totalSlots: 6, minSlotsPerBooking: 1, maxSlotsPerBooking: 4 },
    pricingVersion: 1,
    cancellationPolicy: { type: "FLEXIBLE", freeCancellationHoursBeforeStart: 12 },
    hostId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
    menuId: "menu-2222",
    rating: { average: 4.7, count: 11 },
  },
  {
    ...mockDinners[2],
    description: "Simple millet bowls and comfort food, made with local grains and seasonal vegetables.",
    endAt: "2026-12-29T16:00:00Z",
    bookingClosesAt: "2026-12-29T08:00:00Z",
    capacity: { totalSlots: 6, minSlotsPerBooking: 1, maxSlotsPerBooking: 4 },
    pricingVersion: 2,
    cancellationPolicy: { type: "STRICT", freeCancellationHoursBeforeStart: 48 },
    hostId: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
    menuId: "menu-3333",
    rating: { average: 4.5, count: 6 },
  },
];

export function getMockDinner(id: string) {
  return details.find((d) => d.dinnerId === id) ?? null;
}

export function getMockMenu(id: string) {
  return mockMenus[id] ?? null;
}

export function getMockHost(id: string) {
  const dinner = details.find((d) => d.hostId === id);
  if (!dinner?.host) return null;
  return {
    hostId: dinner.host.hostId,
    displayName: dinner.host.displayName,
    bio: "Home cook sharing regional dishes with a small table of guests.",
    languages: ["English", "Telugu"],
    cuisines: dinner.cuisineTags ?? [],
    verificationStatus: dinner.host.verified ? "VERIFIED" : "UNVERIFIED",
    rating: dinner.host.rating,
  };
}

export function makeMockQuote(dinnerId: string, slots: number) {
  const dinner = getMockDinner(dinnerId);
  if (!dinner || !dinner.pricePerSlot) return null;
  const unit = dinner.pricePerSlot.amount;
  const currency = dinner.pricePerSlot.currency;
  const subtotal = unit * slots;
  const platformFee = Math.round(subtotal * 0.1);
  const tax = Math.round(subtotal * 0.05);
  const total = subtotal + platformFee + tax;
  const now = new Date();
  const validUntil = new Date(now.getTime() + 15 * 60_000);
  return {
    quoteId: `quote-${dinnerId}-${slots}`,
    dinnerId,
    slots,
    availability: { availableSlots: dinner.availableSlots ?? 0, bookable: (dinner.availableSlots ?? 0) >= slots, reason: (dinner.availableSlots ?? 0) >= slots ? null : "SOLD_OUT" },
    pricingVersion: dinner.pricingVersion ?? 1,
    bill: {
      currency,
      lines: [
        { code: "SEAT", description: `${slots} seat${slots === 1 ? "" : "s"} x ${currency} ${(unit / 100).toLocaleString("en-IN")}`, quantity: slots, unitAmount: { amount: unit, currency }, rate: null, amount: { amount: subtotal, currency } },
        { code: "PLATFORM_FEE", description: "Service fee", quantity: 1, unitAmount: null, rate: 0.1, amount: { amount: platformFee, currency } },
        { code: "TAX", description: "Tax", quantity: 1, unitAmount: null, rate: 0.05, amount: { amount: tax, currency } },
      ],
      subtotal: { amount: subtotal, currency },
      platformFee: { amount: platformFee, currency },
      tax: { amount: tax, currency },
      total: { amount: total, currency },
      paymentMode: "PAY_ON_ARRIVAL",
    },
    cancellationPolicy: dinner.cancellationPolicy,
    issuedAt: now.toISOString(),
    validUntil: validUntil.toISOString(),
  } satisfies components["schemas"]["QuoteResponse"];
}
