import { describe, expect, it } from "vitest";
import { cloneMenu, dinnerStore, getMenu, menuStore, publishedDinnersAsSearchResults, updateDinner, upsertMenu } from "./host-store";

describe("host-store", () => {
  it("upserts and finds menus", () => {
    const id = "menu-test-1";
    upsertMenu({ id, title: "Test", status: "DRAFT", sections: [] });
    expect(getMenu(id)?.title).toBe("Test");
    expect(menuStore.find((menu) => menu.id === id)).toBeTruthy();
  });

  it("clones menus with fresh section and item ids", () => {
    const id = "menu-clone-source";
    upsertMenu({
      id,
      title: "Source",
      status: "ACTIVE",
      version: 4,
      sections: [
        { id: "section-source", name: "Mains", courseType: "MAIN", items: [{ id: "item-source", name: "Biryani", dietaryTags: ["halal"], allergens: [] }] },
      ],
    });
    const cloned = cloneMenu(id, "Source copy");
    expect(cloned?.title).toBe("Source copy");
    expect(cloned?.status).toBe("DRAFT");
    expect(cloned?.version).toBe(1);
    const sourceSection = getMenu(id)?.sections?.[0];
    const clonedSection = cloned?.sections?.[0];
    expect(clonedSection?.id).not.toBe(sourceSection?.id);
    expect(clonedSection?.items?.[0]?.id).not.toBe(sourceSection?.items?.[0]?.id);
    expect(clonedSection?.items?.[0]?.dietaryTags).toEqual(["halal"]);
  });

  it("increments dinner versions on update", () => {
    const id = "dinner-update-test";
    dinnerStore.push({ id, status: "DRAFT", version: 1, title: "Draft" });
    const updated = updateDinner(id, { status: "PUBLISHED" });
    expect(updated?.status).toBe("PUBLISHED");
    expect(updated?.version).toBe(2);
    expect(updateDinner("missing-dinner", { status: "COMPLETED" })).toBeNull();
  });

  it("only exposes published dinners in search results", () => {
    dinnerStore.push(
      {
        id: "dinner-published-test",
        status: "PUBLISHED",
        title: "Published dinner",
        publicArea: { locality: "Banjara Hills", approximatePoint: { latitude: 17.4156, longitude: 78.4347 }, radiusMeters: 800 },
      },
      { id: "dinner-draft-test", status: "DRAFT", title: "Hidden dinner" },
    );
    const results = publishedDinnersAsSearchResults({ latitude: 17.4156, longitude: 78.4347 });
    expect(results.some((dinner) => dinner.dinnerId === "dinner-published-test")).toBe(true);
    expect(results.some((dinner) => dinner.dinnerId === "dinner-draft-test")).toBe(false);
    expect(results.find((dinner) => dinner.dinnerId === "dinner-published-test")?.distanceMeters).toBe(0);
  });
});
