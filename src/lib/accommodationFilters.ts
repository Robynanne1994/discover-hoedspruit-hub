import { normalizeSelfCatering } from "./accommodationCsv";

/** Amenities are all-of; false and unset values never match a selected amenity. */
export function matchesAccommodationAmenities(listing: object, selected: string[]): boolean {
  return selected.every((key) => (listing as Record<string, unknown>)[key] === true);
}

export type AccommodationFoodDrinkKey = "self_catering" | "catering_provided" | "has_bar" | "has_restaurant";

export const ACCOMMODATION_FOOD_DRINK_OPTIONS: { key: AccommodationFoodDrinkKey; label: string }[] = [
  { key: "self_catering", label: "Self-Catering" },
  { key: "catering_provided", label: "Catering Provided" },
  { key: "has_bar", label: "Has Bar" },
  { key: "has_restaurant", label: "Has Restaurant" },
];

export type AccommodationFoodDrinkListing = {
  self_catering?: unknown;
  has_bar?: boolean | null;
  has_restaurant?: boolean | null;
};

export function matchesAccommodationFoodDrink(
  listing: AccommodationFoodDrinkListing,
  key: AccommodationFoodDrinkKey,
): boolean {
  if (key === "self_catering") {
    const value = normalizeSelfCatering(listing.self_catering);
    return value === "TRUE" || value === "BOTH";
  }
  if (key === "catering_provided") {
    const value = normalizeSelfCatering(listing.self_catering);
    return value === "FALSE" || value === "BOTH";
  }
  return listing[key] === true;
}

/** Food & Drinks choices are any-of; an empty selection is the All choice. */
export function matchesAccommodationFoodDrinks(
  listing: AccommodationFoodDrinkListing,
  selected: AccommodationFoodDrinkKey[],
): boolean {
  return selected.length === 0 || selected.some((key) => matchesAccommodationFoodDrink(listing, key));
}
