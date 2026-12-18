import { describe, it, expect } from "vitest";
import {
  GROUP_ROW_CAP,
  POPULAR_SEARCHES,
  capGroupRows,
  foundLabel,
  listingSubtitle,
  matchChipLabel,
  seeAllLabel,
  specialSubtitle,
  sumCounts,
  totalOf,
} from "./searchResults";

describe("search result wording", () => {
  it("names a menu match", () => {
    expect(matchChipLabel("foods", "Pizza")).toBe("Menu: Pizza");
  });
  it("names a cuisine match", () => {
    expect(matchChipLabel("cuisine", "Italian")).toBe("Cuisine: Italian");
  });
  it("shows the subcategory name on its own", () => {
    expect(matchChipLabel("subcategory", "Pizzeria")).toBe("Pizzeria");
  });
  it("shows no chip for description, other fields or title matches", () => {
    expect(matchChipLabel("other", null)).toBeNull();
    expect(matchChipLabel(null, null)).toBeNull();
    expect(matchChipLabel("foods", "  ")).toBeNull();
  });
  it("joins category and location, or shows either alone", () => {
    expect(listingSubtitle("Restaurants & Cafés", "Bosveld Village")).toBe("Restaurants & Cafés · Bosveld Village");
    expect(listingSubtitle(null, "Bosveld Village")).toBe("Bosveld Village");
    expect(listingSubtitle("Shopping", "")).toBe("Shopping");
    expect(listingSubtitle(null, null)).toBeNull();
  });
  it("labels special rows", () => {
    expect(specialSubtitle("Sleepers")).toBe("Special · Sleepers");
    expect(specialSubtitle(null)).toBe("Special");
  });
});

describe("All tab groups", () => {
  it("shows at most four rows", () => {
    expect(GROUP_ROW_CAP).toBe(4);
    const rows = Array.from({ length: 21 }, (_, i) => i);
    const { shown, hasMore } = capGroupRows(rows, 21);
    expect(shown).toEqual([0, 1, 2, 3]);
    expect(hasMore).toBe(true);
  });
  it("offers no See All row for four or fewer", () => {
    expect(capGroupRows([1, 2, 3, 4], 4).hasMore).toBe(false);
    expect(capGroupRows([1], 1).shown).toEqual([1]);
  });
  it("words the See All row and the group count", () => {
    expect(seeAllLabel(21, "Listings")).toBe("See All 21 Listings");
    expect(foundLabel(21)).toBe("21 found");
  });
  it("adds the group counts for the All pill", () => {
    expect(sumCounts([21, 3, 0, undefined, 2])).toBe(26);
    expect(sumCounts([])).toBe(0);
  });
  it("uses the database total rather than the rows fetched", () => {
    expect(totalOf([{ total_count: 335 }, { total_count: 335 }])).toBe(335);
    expect(totalOf([{}, {}])).toBe(2);
    expect(totalOf([])).toBe(0);
    expect(totalOf(undefined)).toBe(0);
  });
  it("keeps the popular searches in the agreed order", () => {
    expect([...POPULAR_SEARCHES]).toEqual(["Pizza", "Coffee", "Pharmacy", "Car Wash", "Game Drives", "Kids Activities"]);
  });
});
