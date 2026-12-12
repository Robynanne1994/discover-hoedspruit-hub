import { describe, expect, it } from "vitest";
import {
  accommodationDependentDisabled,
  accommodationDependentValue,
  accommodationParentUpdate,
} from "./accommodationDependencies";

describe("Accommodation dependent toggles", () => {
  it("enables Free Breakfast only when Breakfast is Yes and resets it otherwise", () => {
    expect(accommodationDependentDisabled(true)).toBe(false);
    expect(accommodationDependentDisabled(false)).toBe(true);
    expect(accommodationDependentDisabled(null)).toBe(true);
    expect(accommodationParentUpdate("has_breakfast", false)).toEqual({ breakfast_included: null });
    expect(accommodationParentUpdate("has_breakfast", null)).toEqual({ breakfast_included: null });
    expect(accommodationParentUpdate("has_breakfast", true)).toEqual({});
    expect(accommodationDependentValue(false, true)).toBeNull();
    expect(accommodationDependentValue(true, true)).toBe(true);
  });

  it("enables Airport Shuttle Free only when Airport Shuttle is Yes and resets it otherwise", () => {
    expect(accommodationParentUpdate("has_airport_shuttle", false)).toEqual({ airport_shuttle_free: null });
    expect(accommodationParentUpdate("has_airport_shuttle", null)).toEqual({ airport_shuttle_free: null });
    expect(accommodationParentUpdate("has_airport_shuttle", true)).toEqual({});
    expect(accommodationDependentValue(null, true)).toBeNull();
    expect(accommodationDependentValue(true, false)).toBe(false);
  });
});
