import { describe, it, expect } from "vitest";
import {
  BANK_LISTINGS, GETTING_HERE, GUIDE_IMAGE_SLOTS, LOCAL_LINGO, MONEY_TIPS, SIM_DATA, SIM_LISTINGS, TRANSFER_LISTINGS,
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
    expect(GUIDE_IMAGE_SLOTS.map((s) => s.slot)).toEqual(["getting-here-hero", "sim-data-hero", "local-lingo-hero", "money-tips-hero"]);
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

  it("has the Local Lingo and Money & Tips pills in order", () => {
    expect(LOCAL_LINGO.sections.map((s) => s.pill)).toEqual(["Hoedspruit", "Everyday", "Time", "Food & Drink", "In the Bush"]);
    expect(MONEY_TIPS.sections.map((s) => s.pill)).toEqual(["Cash & Cards", "Tipping", "On Safari", "ATMs"]);
  });

  it("gives a word an example line only where Robyn wrote one", () => {
    const withExample = (words: { word: string; example?: string }[]) => words.filter((w) => w.example).map((w) => w.word);
    expect(withExample(LOCAL_LINGO.hoedspruit.words)).toEqual(["The Hoed", "The R40"]);
    expect(withExample(LOCAL_LINGO.everyday.words)).toEqual(["Howzit", "Lekker", "Eish", "Shame", "Sharp", "Gees", "Babelaas", "Robot"]);
    expect(withExample(LOCAL_LINGO.food)).toEqual(["Dop"]);
    expect(withExample(LOCAL_LINGO.bush)).toEqual([]);
  });

  it("picks banks by subcategory or name and leaves the rest of Financial & Legal out", () => {
    const cats = [{ id: "f", title: "Financial & Legal" }];
    expect(matchingIds(cats, BANK_LISTINGS.category)).toEqual([]);
    expect(matchingIds([{ id: "b", title: "Banks" }, { id: "c", title: "Currency Exchange" }], BANK_LISTINGS.subcategory)).toEqual(["b"]);
    const listings = [
      { id: "1", title: "Capitec Hoedspruit", category_id: "f" }, { id: "2", title: "Absa Hoedspruit", category_id: "f" },
      { id: "3", title: "Lowveld Attorneys", category_id: "f" }, { id: "4", title: "Riverbank Lodge" }, { id: "5", title: "Town Bank", category_id: "f" },
    ];
    expect(pickGuideListings(BANK_LISTINGS, listings, { categoryIds: [], inCategory: [], inSubcategory: ["5"] }).map((l) => l.title))
      .toEqual(["Absa Hoedspruit", "Capitec Hoedspruit", "Town Bank"]);
    expect(guideViewAllHref(BANK_LISTINGS, cats)).toBe("/category/f");
    expect(guideViewAllHref(BANK_LISTINGS, [{ id: "s", title: "Shopping" }])).toBe("/categories");
  });
});
