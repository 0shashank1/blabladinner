import { describe, expect, it } from "vitest";
import { clampSeats, formatDistanceKm, formatMoneyMinor } from "./format";

describe("formatMoneyMinor", () => {
  it("formats INR minor units", () => {
    expect(formatMoneyMinor(120000, "INR", "en-IN")).toContain("1,200");
  });
});

describe("formatDistanceKm", () => {
  it("formats meters under 1 km", () => {
    expect(formatDistanceKm(0.45)).toBe("450 m away");
  });

  it("formats kilometers", () => {
    expect(formatDistanceKm(2.4)).toBe("2.4 km away");
  });
});

describe("clampSeats", () => {
  it("clamps to bounds", () => {
    expect(clampSeats(0, 1, 6)).toBe(1);
    expect(clampSeats(9, 1, 6)).toBe(6);
    expect(clampSeats(3, 1, 6)).toBe(3);
  });
});
