import type { components } from "@/lib/api/schema";

export type Menu = components["schemas"]["MenuResponseV1"];
export type Dinner = components["schemas"]["DinnerResponse"];

const g = globalThis as unknown as { __bbdMenus?: Menu[]; __bbdHostDinners?: Dinner[]; __bbdHostProfile?: components["schemas"]["HostProfileResponse"] | null };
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
