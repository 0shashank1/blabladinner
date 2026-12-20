import { describe, expect, it } from "vitest";
import { messageForError } from "./errors";

describe("messageForError", () => {
  it("maps SOLD_OUT to search action", () => {
    const ui = messageForError({ code: "SOLD_OUT", status: 409, title: "Sold out" });
    expect(ui.message).toMatch(/filled up/);
    expect(ui.action && "href" in ui.action ? ui.action.href : undefined).toBe("/search");
  });

  it("maps PRICE_CHANGED with total", () => {
    const ui = messageForError({ code: "PRICE_CHANGED", status: 409, title: "Price changed" }, { total: "₹1,200" });
    expect(ui.message).toContain("₹1,200");
  });
});
