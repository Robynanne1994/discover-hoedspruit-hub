import { describe, expect, it } from "vitest";
import {
  ACCOMMODATION_FOOD_DRINK_OPTIONS,
  matchesAccommodationFoodDrink,
  matchesAccommodationFoodDrinks,
  matchesAccommodationAmenities,
} from "./accommodationFilters";

describe("accommodation wheelchair amenity", () => {
  it("matches only accommodation explicitly marked wheelchair-friendly", () => {
    expect(matchesAccommodationAmenities({ wheelchair_friendly: true }, ["wheelchair_friendly"])).toBe(true);
    expect(matchesAccommodationAmenities({ wheelchair_friendly: false }, ["wheelchair_friendly"])).toBe(false);
    expect(matchesAccommodationAmenities({ wheelchair_friendly: null }, ["wheelchair_friendly"])).toBe(false);
    expect(matchesAccommodationAmenities({}, ["wheelchair_friendly"])).toBe(false);
  });

  it("keeps other selected amenities required and allows an empty selection", () => {
    expect(matchesAccommodationAmenities({ wheelchair_friendly: true, has_wifi_accom: false }, ["wheelchair_friendly", "has_wifi_accom"])).toBe(false);
    expect(matchesAccommodationAmenities({ wheelchair_friendly: true, has_wifi_accom: true }, ["wheelchair_friendly", "has_wifi_accom"])).toBe(true);
    expect(matchesAccommodationAmenities({ wheelchair_friendly: false }, [])).toBe(true);
  });
});

describe("accommodation Food & Drinks filters", () => {
  it("offers Self-Catering, Catering Provided, Has Bar and Has Restaurant in the requested order", () => {
    expect(ACCOMMODATION_FOOD_DRINK_OPTIONS.map((option) => option.label)).toEqual([
      "Self-Catering", "Catering Provided", "Has Bar", "Has Restaurant",
    ]);
  });

  it("matches Self-Catering for TRUE and BOTH, but not FALSE or blank", () => {
    expect(matchesAccommodationFoodDrink({ self_catering: "TRUE" }, "self_catering")).toBe(true);
    expect(matchesAccommodationFoodDrink({ self_catering: "BOTH" }, "self_catering")).toBe(true);
    expect(matchesAccommodationFoodDrink({ self_catering: "FALSE" }, "self_catering")).toBe(false);
    expect(matchesAccommodationFoodDrink({ self_catering: null }, "self_catering")).toBe(false);
  });

  it("matches Catering Provided for FALSE and BOTH, but not TRUE or blank", () => {
    expect(matchesAccommodationFoodDrink({ self_catering: "FALSE" }, "catering_provided")).toBe(true);
    expect(matchesAccommodationFoodDrink({ self_catering: "BOTH" }, "catering_provided")).toBe(true);
    expect(matchesAccommodationFoodDrink({ self_catering: "TRUE" }, "catering_provided")).toBe(false);
    expect(matchesAccommodationFoodDrink({ self_catering: null }, "catering_provided")).toBe(false);
  });

  it("matches Has Bar and Has Restaurant only when their values are true", () => {
    expect(matchesAccommodationFoodDrink({ has_bar: true }, "has_bar")).toBe(true);
    expect(matchesAccommodationFoodDrink({ has_bar: false }, "has_bar")).toBe(false);
    expect(matchesAccommodationFoodDrink({ has_restaurant: true }, "has_restaurant")).toBe(true);
    expect(matchesAccommodationFoodDrink({ has_restaurant: null }, "has_restaurant")).toBe(false);
  });

  it("treats no selection as All and multiple selections as any-of", () => {
    const listing = { self_catering: "FALSE", has_bar: true, has_restaurant: false };
    expect(matchesAccommodationFoodDrinks(listing, [])).toBe(true);
    expect(matchesAccommodationFoodDrinks(listing, ["self_catering", "has_bar"])).toBe(true);
    expect(matchesAccommodationFoodDrinks(listing, ["self_catering", "has_restaurant"])).toBe(false);
  });
});
