import { describe, it, expect } from "vitest";
import { dialHref } from "./touristsCorner";
import {
  BANK_LISTINGS, CAR_HIRE_LISTINGS, CHARTER_LISTINGS, GETTING_AROUND, GETTING_HERE, GUIDE_IMAGE_SLOTS, HEALTH_SAFETY, LOCAL_LINGO,
  MALARIA, MEDICAL_LISTINGS, MONEY_TIPS, SHUTTLE_LISTINGS, SIM_DATA, SIM_LISTINGS, TAXI_LISTINGS, WEATHER, WHO_FLIES_HERE,
  guideViewAllHref, linkCarHireRows, matchingIds, pickGuideListings, type GuideListingRule,
} from "./touristsGuides";

const none = { categoryIds: [], inCategory: [], inSubcategory: [] };

describe("Tourists Corner guide pages", () => {
  it("has each page's pills in order", () => {
    expect(GETTING_HERE.sections.map((s) => s.pill)).toEqual(["By Air", "By Road"]);
    expect(GETTING_AROUND.sections.map((s) => s.pill)).toEqual(["Shuttles", "Car Hire", "Taxis & Drivers", "Driving"]);
    expect(WHO_FLIES_HERE.sections.map((s) => s.pill)).toEqual(["Airlines", "Lodge Flights", "Tips"]);
    expect(SIM_DATA.sections.map((s) => s.pill)).toEqual(["Your Options", "Local SIM", "Where to Buy", "Signal"]);
  });

  it("uses Robyn's drive times and leaves the network notes she has not given empty", () => {
    expect(GETTING_HERE.road.rows.map((r) => [r.title, r.meta, r.value])).toEqual([
      ["From Johannesburg", "About 450km", "± 6 Hours"], ["From Pretoria", "About 430km", "± 5 Hours"],
      ["From Nelspruit", "About 160km", "± 3 Hours"], ["From Polokwane", "About 200km", "± 3 Hours"],
      ["From Durban", "About 830km", "± 11 Hours"], ["From Bloemfontein", "About 850km", "± 10 Hours"],
      ["From Cape Town", "About 1850km", "± 22 Hours"],
    ]);
    expect(SIM_DATA.localSim.networks.map((r) => [r.title, r.value ?? null])).toEqual([
      ["Vodacom", "Wide coverage"], ["MTN", "Wide coverage"], ["Cell C", null], ["Telkom", null],
    ]);
  });

  it("gives each page's hero, both Malaria products and the four airline logos their own image slot", () => {
    expect(GUIDE_IMAGE_SLOTS.map((s) => s.slot)).toEqual([
      "getting-here-hero", "sim-data-hero", "local-lingo-hero", "money-tips-hero", "weather-hero", "health-safety-hero",
      "malaria-peaceful-sleep", "malaria-tabard",
      "getting-around-hero", "who-flies-here-hero", "logo-airlink", "logo-flysafair", "logo-cemair", "logo-fedair",
    ]);
  });

  it("matches shuttle and transfer subcategories but not medical transport, car hire or airports", () => {
    const subs = [
      { id: "a", title: "Shuttles & Transfers" }, { id: "b", title: "Car Hire" }, { id: "c", title: "Airport Transfers" },
      { id: "d", title: "Medical Transport" }, { id: "e", title: "Airports" },
    ];
    expect(matchingIds(subs, SHUTTLE_LISTINGS.subcategory)).toEqual(["a", "c"]);
    expect(matchingIds([{ id: "t", title: "Transport" }], SHUTTLE_LISTINGS.category)).toEqual([]);
  });

  it("sends View All to the matching category, otherwise the category list", () => {
    const cats = [{ id: "s", title: "Shopping" }, { id: "t", title: "Transport" }];
    for (const rule of [SHUTTLE_LISTINGS, TAXI_LISTINGS, CAR_HIRE_LISTINGS, CHARTER_LISTINGS]) expect(guideViewAllHref(rule, cats)).toBe("/category/t");
    expect(guideViewAllHref(SIM_LISTINGS, cats)).toBe("/categories");
  });

  it("keeps charter and helicopter operators out of the shuttles rail and puts them in the charters rail", () => {
    const listings = [
      { id: "1", title: "Bastion Aviation Hoedspruit" }, { id: "2", title: "Big Game Heli - Helicopter Services" }, { id: "3", title: "BRELL" },
      { id: "4", title: "ZRRR Shuttle" }, { id: "5", title: "Avis Car Hire Eastgate Airport", category_id: "t" },
    ];
    // All but Avis are tagged Shuttles & Transfers; the first two are also tagged Helicopter Charters.
    const shuttleLinks = { categoryIds: [], inCategory: [], inSubcategory: ["1", "2", "3", "4"], excluded: ["1", "2"] };
    expect(pickGuideListings(SHUTTLE_LISTINGS, listings, shuttleLinks).map((l) => l.title)).toEqual(["ZRRR Shuttle"]);
    expect(pickGuideListings(CHARTER_LISTINGS, listings, { categoryIds: [], inCategory: [], inSubcategory: ["1", "2"] }).map((l) => l.title))
      .toEqual(["Bastion Aviation Hoedspruit", "Big Game Heli - Helicopter Services", "BRELL"]);
    expect(matchingIds(
      [{ id: "h", title: "Helicopter Charters" }, { id: "s", title: "Scenic Flights" }, { id: "c", title: "Charter Flights" }, { id: "x", title: "Shuttles & Transfers" }, { id: "f", title: "Flight Schools" }],
      CHARTER_LISTINGS.subcategory,
    )).toEqual(["h", "s", "c"]);
  });

  it("picks taxis and private drivers by name", () => {
    const listings = [
      { id: "1", title: "Hoedspruit Cab Co." }, { id: "2", title: "TT’s Bush Taxi" }, { id: "3", title: "Hoedspruit Private Rides" },
      { id: "4", title: "Safari Link" }, { id: "5", title: "Cabin Fever Lodge" },
    ];
    expect(pickGuideListings(TAXI_LISTINGS, listings, none).map((l) => l.title))
      .toEqual(["Hoedspruit Cab Co.", "Hoedspruit Private Rides", "TT’s Bush Taxi"]);
  });

  it("links a car hire row to the company's own listing and leaves the rest plain", () => {
    const listings = [
      { id: "e2", title: "Europcar Hoedspruit" }, { id: "e1", title: "Europcar Eastgate Airport" },
      { id: "a", title: "Avis Car Hire Eastgate Airport" }, { id: "b", title: "Bluu Car Rental" },
    ];
    const rows = linkCarHireRows([...GETTING_AROUND.carHire.desks, ...GETTING_AROUND.carHire.delivered], listings);
    expect(rows.map((r) => [r.title, r.to ?? null])).toEqual([
      ["Avis", "/listing/a"], ["Budget", null], ["First Car Rental", null], ["Europcar", "/listing/e1"], ["Tempest", null], ["Sixt", null],
    ]);
    expect(linkCarHireRows(GETTING_AROUND.carHire.desks, undefined).every((r) => !r.to)).toBe(true);
  });

  it("sends each airline card to its own website", () => {
    expect([...WHO_FLIES_HERE.airlines.cards, WHO_FLIES_HERE.lodge.card].map((a) => [a.name, a.site, a.href])).toEqual([
      ["Airlink", "flyairlink.com", "https://www.flyairlink.com"], ["FlySafair", "flysafair.co.za", "https://www.flysafair.co.za"],
      ["CemAir", "flycemair.co.za", "https://www.flycemair.co.za"], ["FedAir", "fedair.com", "https://www.fedair.com"],
    ]);
  });

  it("picks network and phone shops by name and leaves other shops out", () => {
    const listings = [
      { id: "1", title: "Vodacom Shop Hoedspruit" }, { id: "2", title: "MTN" }, { id: "3", title: "King Cellular" },
      { id: "4", title: "Lowveld Computers" }, { id: "5", title: "Telkom Direct", is_active: false },
    ];
    expect(pickGuideListings(SIM_LISTINGS, listings, none).map((l) => l.title))
      .toEqual(["King Cellular", "MTN", "Vodacom Shop Hoedspruit"]);
  });

  it("shows the closest matches before the rest of the category, at most eight", () => {
    const rule: GuideListingRule = { key: "x", categoryTerms: [], titleTerms: [], category: /^transport$/i, subcategory: /shuttle/i };
    const listings = Array.from({ length: 10 }, (_, i) => ({ id: `l${i}`, title: `Listing ${i}`, category_id: "t" }));
    const picked = pickGuideListings(rule, listings, { categoryIds: ["t"], inCategory: [], inSubcategory: ["l9", "l7"] });
    expect(picked).toHaveLength(8);
    expect(picked.slice(0, 3).map((l) => l.id)).toEqual(["l7", "l9", "l0"]);
  });

  it("returns nothing when no listing matches, so the row hides", () => {
    expect(pickGuideListings(SHUTTLE_LISTINGS, [{ id: "x", title: "Bakery", category_id: "food" }], none)).toEqual([]);
  });

  it("has the Local Lingo and Money & Tips pills in order", () => {
    expect(LOCAL_LINGO.sections.map((s) => s.pill)).toEqual(["Hoedspruit", "Everyday", "Time", "Food & Drink", "In the Bush"]);
    expect(MONEY_TIPS.sections.map((s) => s.pill)).toEqual(["Cash & Cards", "Tipping", "On Safari", "ATMs"]);
  });

  it("gives a word an example line only where Robyn wrote one", () => {
    const withExample = (words: { word: string; example?: string }[]) => words.filter((w) => w.example).map((w) => w.word);
    expect(withExample(LOCAL_LINGO.hoedspruit.words)).toEqual(["The Hoed", "The R40"]);
    expect(withExample(LOCAL_LINGO.everyday.words)).toEqual([]);
    expect(withExample(LOCAL_LINGO.food)).toEqual([]);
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

  it("has the Weather, Health & Safety and Malaria pills in order", () => {
    expect(WEATHER.sections.map((s) => s.pill)).toEqual(["Seasons", "When to Visit", "What to Pack", "Heat"]);
    expect(HEALTH_SAFETY.sections.map((s) => s.pill)).toEqual(["Emergencies", "Malaria", "Bush Safety"]);
    expect(MALARIA.sections.map((s) => s.pill)).toEqual(["About", "Prevention", "Repellents", "Symptoms"]);
  });

  it("dials the four emergency numbers", () => {
    expect(HEALTH_SAFETY.emergencies.rows.map((r) => [r.title, dialHref(r.number)])).toEqual([
      ["Emergency From a Mobile", "tel:112"], ["Police", "tel:10111"], ["Ambulance", "tel:10177"],
      ["Hoedspruit Private Hospital", "tel:0103000280"],
    ]);
  });

  it("badges only winter as best for game viewing", () => {
    expect(WEATHER.seasons.cards.map((c) => [c.name, c.temperature, c.badge ?? null])).toEqual([
      ["Summer", "About 32°", null], ["Autumn", "27 - 31°", null], ["Winter", "About 25°", "Best for game viewing"], ["Spring", "29° +", null],
    ]);
  });

  it("picks pharmacies and doctors by subcategory and leaves the rest of Health & Medical out", () => {
    const subs = [
      { id: "p", title: "Pharmacies" }, { id: "d", title: "Doctors & GPs" }, { id: "g", title: "GPs" },
      { id: "x", title: "Dentists" }, { id: "m", title: "Medical Aid" },
    ];
    expect(matchingIds(subs, MEDICAL_LISTINGS.subcategory)).toEqual(["p", "d", "g"]);
    const cats = [{ id: "h", title: "Health & Medical" }];
    expect(matchingIds(cats, MEDICAL_LISTINGS.category)).toEqual([]);
    expect(guideViewAllHref(MEDICAL_LISTINGS, cats)).toBe("/category/h");
    const listings = [
      { id: "1", title: "Town Pharmacy", category_id: "h" }, { id: "2", title: "Smile Dental", category_id: "h" },
      { id: "3", title: "DR Design Construction" },
    ];
    expect(pickGuideListings(MEDICAL_LISTINGS, listings, { categoryIds: [], inCategory: [], inSubcategory: ["1"] }).map((l) => l.title))
      .toEqual(["Town Pharmacy"]);
  });
});
