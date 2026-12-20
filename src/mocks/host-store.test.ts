import { describe, expect, it } from "vitest";
import { getMenu, menuStore, upsertMenu } from "./host-store";

describe("host-store", () => {
  it("upserts and finds menus", () => {
    const id = "menu-test-1";
    upsertMenu({ id, title: "Test", status: "DRAFT", sections: [] });
    expect(getMenu(id)?.title).toBe("Test");
    expect(menuStore.find((m) => m.id === id)).toBeTruthy();
  });
});
