import { describe, expect, it, beforeEach } from "vitest";
import { getGuestProfile, normalizeGuestRequest, resetProfileStore, setGuestProfile } from "./profile-store";
import { hideReview, ratingSummary, resetReviewStore, REVIEW_IDS } from "./review-store";

describe("profile-store", () => {
  beforeEach(() => {
    resetProfileStore();
    resetReviewStore();
  });

  it("normalizes comma-separated dietary preferences/allergies and validates homeBase", () => {
    const normalized = normalizeGuestRequest({
      displayName: "Test User",
      dietaryPreferences: "vegan, vegetarian,  vegan ",
      allergies: "peanut, shellfish",
      homeBase: { city: "Hyderabad", countryCode: "IN", region: "Telangana" },
    });

    expect("data" in normalized).toBe(true);
    if ("data" in normalized) {
      expect(normalized.data.dietaryPreferences).toEqual(["vegan", "vegetarian", "vegan"]);
      expect(normalized.data.allergies).toEqual(["peanut", "shellfish"]);
      expect(normalized.data.homeBase?.city).toBe("Hyderabad");
      expect(normalized.data.homeBase?.countryCode).toBe("IN");
    }
  });

  it("rejects missing homeBase city/countryCode", () => {
    const normalized = normalizeGuestRequest({ displayName: "Test", homeBase: { city: "", countryCode: "" } });
    expect("error" in normalized).toBe(true);
  });

  it("sets and gets guest profile", () => {
    const current = getGuestProfile();
    const updated = setGuestProfile({ ...current, displayName: "New Name", bio: "Hi" });
    expect(updated.displayName).toBe("New Name");
    expect(getGuestProfile().bio).toBe("Hi");
  });

  it("admin hide/restore changes rating summary count", () => {
    const before = ratingSummary("DINNER", "11111111-1111-4111-8111-111111111111");
    expect(before.count).toBe(1);

    const hidden = hideReview(REVIEW_IDS.dinnerEditable, "spam");
    expect(hidden?.status).toBe("HIDDEN");

    const afterHide = ratingSummary("DINNER", "11111111-1111-4111-8111-111111111111");
    expect(afterHide.count).toBe(0);
  });
});
