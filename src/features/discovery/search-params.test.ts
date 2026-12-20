import { describe, expect, it } from "vitest";
import { parseSearchParams, toSearchParams } from "./search-params";

describe("search params", () => {
  it("parses filters from URL", () => {
    const sp = new URLSearchParams("lat=17.4&lng=78.4&radiusKm=12&seats=3&dietary=vegan,halal&sort=startAt&where=Hyderabad");
    const filters = parseSearchParams(sp);
    expect(filters.lat).toBe(17.4);
    expect(filters.lng).toBe(78.4);
    expect(filters.radiusKm).toBe(12);
    expect(filters.seats).toBe(3);
    expect(filters.dietary).toEqual(["vegan", "halal"]);
    expect(filters.sort).toBe("startAt");
    expect(filters.where).toBe("Hyderabad");
  });

  it("serializes filters to URL", () => {
    const sp = toSearchParams({
      where: "Banjara Hills",
      lat: 17.4156,
      lng: 78.4347,
      radiusKm: 10,
      seats: 2,
      dietary: ["vegetarian"],
      cuisine: [],
      sort: "distance",
    });
    expect(sp.get("where")).toBe("Banjara Hills");
    expect(sp.get("lat")).toBe("17.4156");
    expect(sp.get("radiusKm")).toBeNull();
    expect(sp.get("seats")).toBe("2");
    expect(sp.get("dietary")).toBe("vegetarian");
  });
});
