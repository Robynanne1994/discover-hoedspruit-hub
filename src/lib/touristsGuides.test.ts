import { describe, it, expect } from "vitest";
import { dialHref } from "./touristsCorner";
import {
  CAR_HIRE_LISTINGS, CHARTER_LISTINGS, DOCTOR_LISTINGS, GETTING_AROUND, GETTING_HERE, GUIDE_IMAGE_SLOTS, HEALTH_SAFETY, LOCAL_LINGO,
  MALARIA, MONEY_TIPS, PHARMACY_LISTINGS, SHUTTLE_LISTINGS, SIM_DATA, SIM_LISTINGS, TAXI_LISTINGS, WEATHER, WHO_FLIES_HERE,
  currentSeasonName, guideViewAllHref, linkCarHireRows, matchingIds, pickGuideListings, type GuideListingRule,
} from "./touristsGuides";

const none = { categoryIds: [], inCategory: [], inSubcategory: [] };

describe("Tourists Corner guide pages", () => {
  it("has each page's pills in order", () => {
    expect(GETTING_HERE.sections.map((s) => s.pill)).toEqual(["By Air", "By Road"]);
    expect(GETTING_AROUND.sections.map((s) => s.pill)).toEqual(["Shuttles", "Car Hire", "Taxis & Drivers", "Driving"]);
    expect(WHO_FLIES_HERE.sections.map((s) => s.pill)).toEqual(["Airlines", "Lodge Flights", "Tips"]);
    expect(SIM_DATA.sections.map((s) => s.pill)).toEqual(["Your Options", "Local SIM", "Where to Buy", "Signal"]);
  });

  it("uses Robyn's drive times and the network notes she has given", () => {
    expect(GETTING_HERE.road.rows.map((r) => [r.title, r.meta, r.value])).toEqual([
      ["From Nelspruit", "About 160km", "± 3 Hours"], ["From Polokwane", "About 200km", "± 3 Hours"],
      ["From Pretoria", "About 430km", "± 5 Hours"], ["From Johannesburg", "About 450km", "± 6 Hours"],
      ["From Bloemfontein", "About 850km", "± 10 Hours"], ["From Durban", "About 830km", "± 11 Hours"],
      ["From Cape Town", "About 1850km", "± 22 Hours"],
    ]);
    expect(SIM_DATA.localSim.networks.map((r) => [r.title, r.value ?? null])).toEqual([
      ["Vodacom", "Wide Coverage"], ["MTN", "Wide Coverage"], ["Cell C", "Via MTN"], ["Telkom", "Via Vodacom"],
    ]);
  });

  it("gives each page's hero, both Malaria products and the four airline logos their own image slot", () => {
    expect(GUIDE_IMAGE_SLOTS.map((s) => s.slot)).toEqual([
      "getting-here-hero", "sim-data-hero", "local-lingo-hero", "money-tips-hero", "weather-hero", "health-safety-hero",
      "malaria-peaceful-sleep", "malaria-tabard",
      "getting-around-hero", "logo-airlink", "logo-flysafair", "logo-cemair", "logo-fedair",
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
    expect(MONEY_TIPS.sections.map((s) => s.pill)).toEqual(["Currency", "Cash & Cards", "Tipping", "On Safari", "ATMs"]);
  });

  it("gives a word an example line only where Robyn wrote one", () => {
    const withExample = (words: { word: string; example?: string }[]) => words.filter((w) => w.example).map((w) => w.word);
    expect(withExample(LOCAL_LINGO.hoedspruit.words)).toEqual(["The Hoed", "The R40"]);
    expect(withExample(LOCAL_LINGO.everyday.words)).toEqual([]);
    expect(withExample(LOCAL_LINGO.food)).toEqual([]);
    expect(withExample(LOCAL_LINGO.bush)).toEqual([]);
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

  it("selects the current season from the South African calendar month", () => {
    const expected = ["Summer", "Summer", "Autumn", "Autumn", "Autumn", "Winter", "Winter", "Winter", "Spring", "Spring", "Spring", "Summer"];
    expect(expected.map((_, month) => currentSeasonName(new Date(Date.UTC(2026, month, 15, 12))))).toEqual(expected);
    expect(currentSeasonName(new Date("2026-02-28T22:30:00Z"))).toBe("Autumn");
    expect(currentSeasonName(new Date("2026-11-30T22:30:00Z"))).toBe("Summer");
  });

  it("has the season temperatures, descriptions and winter badge", () => {
    expect(WEATHER.seasons.intro).toBe("Hoedspruit is warm most of the year. Tap a season below to see what to expect.");
    expect(WEATHER.seasons.cards.map((c) => [c.name, c.months, c.average, c.low, c.high, c.text, c.badge ?? null])).toEqual([
      ["Summer", "December - February", "26°C", "20°C", "31°C", "Hot and humid, with afternoon thunderstorms. The bush turns lush and green, and some days go over 40°C.", null],
      ["Autumn", "March - May", "23°C", "16°C", "29°C", "Warm, sunny days and cooler evenings. Less rain and less humid.", null],
      ["Winter", "June - August", "18°C", "11°C", "26°C", "Dry, sunny days with clear skies. Early mornings and evenings get chilly.", "Best for game viewing"],
      ["Spring", "September - November", "23°C", "17°C", "29°C", "Heats up fast. Dry and dusty until the first rains, then storms and fresh green bush.", null],
    ]);
    expect(WEATHER.seasons.note).toEqual({
      icon: "Thermometer",
      title: "Averages Hide the Extremes",
      text: "Summer days can go over 40°C. In winter, an open game vehicle at sunrise feels much colder than the low.",
    });
  });

  it("has the packing intro and all three groups in order with Robyn's exact wording", () => {
    expect(WEATHER.packIntro).toBe("Start with the basics, then add the extras for the time of year you're visiting.");
    expect(WEATHER.pack).toEqual([
      { label: "All Year Round", icon: "Luggage", items: ["Sunscreen, a hat and sunglasses", "Insect repellent", "Neutral-coloured clothing for game drives", "Comfortable, closed shoes for bush walks", "Binoculars and a camera"] },
      { label: "Winter Extras", icon: "Snowflake", items: ["A warm, windproof jacket for game drives", "A beanie, scarf and gloves", "Layers you can remove as the day warms up", "Long trousers and warm socks", "Moisturiser and lip balm for the dry air"] },
      { label: "Summer Extras", icon: "Sun", items: ["Light, loose-fitting, breathable clothing", "Swimwear and sandals", "A light rain jacket for afternoon thunderstorms", "Lightweight long sleeves for mosquito protection", "After-sun lotion or aloe vera gel"] },
    ]);
  });

  it("picks pharmacies and doctors on their own rows and leaves the rest of Health & Medical out", () => {
    const subs = [
      { id: "p", title: "Pharmacies" }, { id: "d", title: "Doctors & GPs" }, { id: "g", title: "GPs" },
      { id: "x", title: "Dentists" }, { id: "m", title: "Medical Aid" },
    ];
    expect(matchingIds(subs, PHARMACY_LISTINGS.subcategory)).toEqual(["p"]);
    expect(matchingIds(subs, DOCTOR_LISTINGS.subcategory)).toEqual(["d", "g"]);
    const cats = [{ id: "h", title: "Health & Medical" }];
    expect(matchingIds(cats, PHARMACY_LISTINGS.category)).toEqual([]);
    expect(matchingIds(cats, DOCTOR_LISTINGS.category)).toEqual([]);
    expect(guideViewAllHref(PHARMACY_LISTINGS, cats)).toBe("/category/h");
    expect(guideViewAllHref(DOCTOR_LISTINGS, cats)).toBe("/category/h");
    const listings = [
      { id: "1", title: "Town Pharmacy", category_id: "h" }, { id: "2", title: "Smile Dental", category_id: "h" },
      { id: "3", title: "DR Design Construction" }, { id: "4", title: "Hoedspruit Family Practice", category_id: "h" },
    ];
    // The hook resolves subcategories first, so each row only ever sees its own listings.
    expect(pickGuideListings(PHARMACY_LISTINGS, listings, { categoryIds: [], inCategory: [], inSubcategory: ["1"] }).map((l) => l.title))
      .toEqual(["Town Pharmacy"]);
    expect(pickGuideListings(DOCTOR_LISTINGS, listings, { categoryIds: [], inCategory: [], inSubcategory: ["4"] }).map((l) => l.title))
      .toEqual(["Hoedspruit Family Practice"]);
  });
});
