import { describe, it, expect } from "vitest";
import {
  GETTING_HERE, GUIDE_IMAGE_SLOTS, SIM_DATA, SIM_LISTINGS, TRANSFER_LISTINGS,
  guideViewAllHref, matchingIds, pickGuideListings,
} from "./touristsGuides";

const none = { categoryIds: [], inCategory: [], inSubcategory: [] };

describe("Tourists Corner guide pages", () => {
  it("has the four pills on each page, in order", () => {
    expect(GETTING_HERE.sections.map((s) => s.pill)).toEqual(["By Air", "By Road", "Transfers", "Getting Around"]);
    expect(SIM_DATA.sections.map((s) => s.pill)).toEqual(["Your Options", "Local SIM", "Where to Buy", "Signal"]);
  });

  it("leaves the values Robyn has not given empty", () => {
    expect(GETTING_HERE.road.rows.map((r) => r.value ?? null)).toEqual(["5 to 6 hours", "About 5 hours", null]);
    expect(SIM_DATA.localSim.networks.map((r) => [r.title, r.value ?? null])).toEqual([
      ["Vodacom", "Wide coverage"], ["MTN", "Wide coverage"], ["Cell C", null], ["Telkom", null],
    ]);
  });

  it("gives each page's hero its own image slot", () => {
    expect(GUIDE_IMAGE_SLOTS.map((s) => s.slot)).toEqual(["getting-here-hero", "sim-data-hero"]);
  });

  it("matches transport, shuttle, transfer and car hire names but not medical transport", () => {
    const subs = [
      { id: "a", title: "Shuttles & Transfers" }, { id: "b", title: "Car Hire" }, { id: "c", title: "Airport Transfers" },
      { id: "d", title: "Medical Transport" }, { id: "e", title: "Airports" },
    ];
    expect(matchingIds(subs, TRANSFER_LISTINGS.subcategory)).toEqual(["a", "b", "c"]);
    expect(matchingIds([{ id: "t", title: "Transport" }, { id: "s", title: "Shopping" }], TRANSFER_LISTINGS.category)).toEqual(["t"]);
  });

  it("sends View All to the matching category, otherwise the category list", () => {
    const cats = [{ id: "s", title: "Shopping" }, { id: "t", title: "Transport" }];
    expect(guideViewAllHref(TRANSFER_LISTINGS, cats)).toBe("/category/t");
    expect(guideViewAllHref(SIM_LISTINGS, cats)).toBe("/categories");
  });

  it("picks network and phone shops by name and leaves other shops out", () => {
    const listings = [
      { id: "1", title: "Vodacom Shop Hoedspruit" }, { id: "2", title: "MTN" }, { id: "3", title: "King Cellular" },
      { id: "4", title: "Lowveld Computers" }, { id: "5", title: "Telkom Direct", is_active: false },
    ];
    expect(pickGuideListings(SIM_LISTINGS, listings, none).map((l) => l.title))
      .toEqual(["King Cellular", "MTN", "Vodacom Shop Hoedspruit"]);
  });

  it("shows transfer and car hire listings before the rest of the category, at most eight", () => {
    const listings = Array.from({ length: 10 }, (_, i) => ({ id: `l${i}`, title: `Listing ${i}`, category_id: "t" }));
    const picked = pickGuideListings(TRANSFER_LISTINGS, listings, { categoryIds: ["t"], inCategory: [], inSubcategory: ["l9", "l7"] });
    expect(picked).toHaveLength(8);
    expect(picked.slice(0, 3).map((l) => l.id)).toEqual(["l7", "l9", "l0"]);
  });

  it("returns nothing when no listing matches, so the row hides", () => {
    expect(pickGuideListings(TRANSFER_LISTINGS, [{ id: "x", title: "Bakery", category_id: "food" }], none)).toEqual([]);
  });
});
