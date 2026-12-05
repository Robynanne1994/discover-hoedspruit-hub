import { describe, it, expect } from "vitest";
import {
  CATEGORY_CARD_LABEL_FIELD,
  CATEGORY_MEMBERSHIP_FIELD,
  CATEGORY_SUBCATEGORY_FIELD,
  getCSVHeadersForCategory,
  getUniversalCSVHeaders,
  getUniversalContentFields,
  getUniversalDbFields,
  getCategorySpecificFields,
  LISTING_FIELD_SPECS,
} from "./categoryFields";
import { isImageCsvColumn } from "./csvImageColumns";
import { getFieldReference } from "./listingFieldOptions";

// A sample of the universal content columns: name, contacts, location, hours.
// These are what a category upload must never be able to change.
const UNIVERSAL_SAMPLE = [
  "long_description", "location", "phone", "email", "website",
  "whatsapp", "opening_hours", "is_featured", "google_rating", "km_from_town",
  "custom_title_1", "good_to_know",
];

const CATEGORIES = [
  "Restaurants & Cafés",
  "Accommodation",
  "Shopping",
  "NGOs & Volunteering",
  "Home & Garden",
  "Weddings & Events",
  "Trades & Services",
  "Wellness & Beauty",
];

describe("universal vs category CSV columns", () => {
  it("adds treatment_filters as pipe-separated values on the Wellness & Beauty sheet only", () => {
    expect(getCSVHeadersForCategory("Wellness & Beauty")).toContain("treatment_filters");
    expect(getCategorySpecificFields("Wellness & Beauty")).toContain("treatment_filters");
    expect(LISTING_FIELD_SPECS.treatment_filters.type).toBe("str_array");
    expect(getFieldReference("treatment_filters")).toContain("Massage|Facials|Waxing");
    expect(getUniversalCSVHeaders()).not.toContain("treatment_filters");
    expect(getCSVHeadersForCategory("Shopping")).not.toContain("treatment_filters");
  });
  it("puts the TRUE/FALSE shop_in-store field directly before order_online on Shopping sheets", () => {
    const headers = getCSVHeadersForCategory("Shopping");
    expect(headers[headers.indexOf("order_online") - 1]).toBe("shop_in-store");
    expect(LISTING_FIELD_SPECS["shop_in-store"].type).toBe("bool");
    expect(getFieldReference("shop_in-store")).toContain("TRUE or FALSE");
    expect(getUniversalCSVHeaders()).not.toContain("shop_in-store");
  });
  it("retires plant_types from Home & Garden imports, exports and references", () => {
    expect(getCSVHeadersForCategory("Home & Garden")).toEqual([
      "title", "card_primary_subcategory", "subcategories",
      "services_offered",
    ]);
    expect(getCategorySpecificFields("Home & Garden")).toEqual([
      "services_offered",
    ]);
    expect(LISTING_FIELD_SPECS).not.toHaveProperty("plant_types");
    expect(getUniversalDbFields()).not.toContain("plant_types");
    expect(getFieldReference("plant_types")).toBe("");
  });

  it("retires sleeps_children from Accommodation imports, exports and references", () => {
    expect(getCSVHeadersForCategory("Accommodation")).not.toContain("sleeps_children");
    expect(getCategorySpecificFields("Accommodation")).not.toContain("sleeps_children");
    expect(LISTING_FIELD_SPECS).not.toHaveProperty("sleeps_children");
    expect(getUniversalDbFields()).not.toContain("sleeps_children");
    expect(getFieldReference("sleeps_children")).toBe("");
  });

  it("retires details_display_mode from the universal sheet — it is set in the editor only", () => {
    expect(getUniversalCSVHeaders()).not.toContain("details_display_mode");
    expect(getUniversalDbFields()).not.toContain("details_display_mode");
    expect(getUniversalContentFields()).not.toContain("details_display_mode");
    expect(LISTING_FIELD_SPECS).not.toHaveProperty("details_display_mode");
    expect(getFieldReference("details_display_mode")).toBe("");
  });

  it("keeps every universal content field off the category sheets", () => {
    for (const category of [...CATEGORIES, null]) {
      const headers = getCSVHeadersForCategory(category);
      for (const field of UNIVERSAL_SAMPLE) {
        expect(headers, `${field} leaked into the ${category} CSV`).not.toContain(field);
      }
    }
  });

  it("still gives every category sheet the title to match rows on", () => {
    for (const category of [...CATEGORIES, null]) {
      expect(getCSVHeadersForCategory(category)[0]).toBe("title");
    }
  });

  it("puts the universal content fields on the universal sheet", () => {
    const headers = getUniversalCSVHeaders();
    for (const field of UNIVERSAL_SAMPLE) expect(headers).toContain(field);
  });

  it("shares no column but title between a category sheet and the universal one", () => {
    // `title` is the row's match key, so both sheets need it. Every other column
    // belongs to exactly one sheet — nothing is filled in twice.
    const universal = new Set(getUniversalCSVHeaders());
    for (const category of [...CATEGORIES, null]) {
      const shared = getCSVHeadersForCategory(category).filter((h) => universal.has(h));
      expect(shared, `${category} CSV repeats universal columns`).toEqual(["title"]);
    }
  });

  it("keeps image columns off every sheet — images are set in the backend only", () => {
    for (const category of [...CATEGORIES, null]) {
      expect(getCSVHeadersForCategory(category).filter(isImageCsvColumn)).toEqual([]);
    }
    expect(getUniversalCSVHeaders().filter(isImageCsvColumn)).toEqual([]);
  });

  it("carries the category's own fields on its sheet only", () => {
    // cuisine is a Restaurant field; sleeps is an Accommodation one.
    expect(getCSVHeadersForCategory("Restaurants & Cafés")).toContain("cuisine");
    expect(getCSVHeadersForCategory("Accommodation")).not.toContain("cuisine");
    expect(getCSVHeadersForCategory("Accommodation")).toContain("sleeps");
    expect(getUniversalCSVHeaders()).not.toContain("cuisine");
  });

  it("leaves amenities off the Accommodation sheet — each amenity has its own column", () => {
    expect(getCSVHeadersForCategory("Accommodation")).not.toContain("amenities");
    expect(getUniversalCSVHeaders()).not.toContain("amenities");
  });

  it("puts exclusive_use and self_catering immediately after min_nights on the Accommodation sheet", () => {
    const headers = getCSVHeadersForCategory("Accommodation");
    const minNights = headers.indexOf("min_nights");
    expect(headers.slice(minNights, minNights + 3)).toEqual([
      "min_nights", "exclusive_use", "self_catering",
    ]);
    expect(LISTING_FIELD_SPECS.exclusive_use.type).toBe("bool");
    expect(LISTING_FIELD_SPECS.self_catering.type).toBe("str");
    expect(getFieldReference("exclusive_use")).toContain("TRUE or FALSE");
    expect(getFieldReference("self_catering")).toContain("TRUE, FALSE or BOTH");
    expect(getUniversalCSVHeaders()).not.toContain("exclusive_use");
    expect(getUniversalCSVHeaders()).not.toContain("self_catering");
  });
});

describe("card_primary_subcategory as a CSV column", () => {
  it("is on every category sheet, because the right label depends on the category", () => {
    for (const category of [...CATEGORIES, null]) {
      expect(getCSVHeadersForCategory(category)).toContain(CATEGORY_CARD_LABEL_FIELD);
    }
  });

  it("is on no universal sheet — that sheet has no category to answer for", () => {
    expect(getUniversalCSVHeaders()).not.toContain(CATEGORY_CARD_LABEL_FIELD);
    expect(getUniversalContentFields()).not.toContain(CATEGORY_CARD_LABEL_FIELD);
  });

  it("appears exactly once per category sheet", () => {
    for (const category of CATEGORIES) {
      const headers = getCSVHeadersForCategory(category);
      expect(headers.filter((h) => h === CATEGORY_CARD_LABEL_FIELD)).toHaveLength(1);
    }
  });
});

describe("categories vs subcategories as CSV columns", () => {
  it("asks for the listing's category set on the universal sheet alone", () => {
    // Which categories a listing belongs to is one answer for the whole listing,
    // so it is given once. A category sheet already knows its own category.
    expect(getUniversalCSVHeaders()).toContain(CATEGORY_MEMBERSHIP_FIELD);
    for (const category of [...CATEGORIES, null]) {
      expect(
        getCSVHeadersForCategory(category),
        `${category} CSV repeats the categories column`,
      ).not.toContain(CATEGORY_MEMBERSHIP_FIELD);
    }
  });

  it("asks for subcategories on the category sheets alone", () => {
    // Subcategories are per category — "Nurseries" under Home & Garden and
    // "Builders" under Building & Renovation — so the universal sheet, which has
    // no category to scope them to, never asks.
    for (const category of [...CATEGORIES, null]) {
      expect(getCSVHeadersForCategory(category)).toContain(CATEGORY_SUBCATEGORY_FIELD);
    }
    expect(getUniversalCSVHeaders()).not.toContain(CATEGORY_SUBCATEGORY_FIELD);
  });

  it("sits the subcategories column straight after the card label column", () => {
    // Robyn's spreadsheet order: the two per-category junction columns belong
    // together, so subcategories follows card_primary_subcategory on every
    // category sheet rather than trailing the category's own fields.
    for (const category of [...CATEGORIES, null]) {
      const headers = getCSVHeadersForCategory(category);
      const labelIndex = headers.indexOf(CATEGORY_CARD_LABEL_FIELD);
      expect(headers[labelIndex + 1], `${category} CSV`)
        .toBe(CATEGORY_SUBCATEGORY_FIELD);
    }
  });

  it("keeps both junction columns out of the DB field list", () => {
    // They are junction tables, not columns on `listings`: writing either into a
    // listings payload would fail the upsert.
    const dbFields = getUniversalDbFields();
    expect(dbFields).not.toContain(CATEGORY_MEMBERSHIP_FIELD);
    expect(dbFields).not.toContain(CATEGORY_SUBCATEGORY_FIELD);
  });

  it("makes a category upload read past a leftover categories column", () => {
    // An older category export still carries one. It is reported and ignored
    // rather than written, so the universal sheet stays the only thing that can
    // move a listing between categories.
    expect(getUniversalContentFields()).toContain(CATEGORY_MEMBERSHIP_FIELD);
    expect(getUniversalContentFields()).not.toContain(CATEGORY_SUBCATEGORY_FIELD);
  });
});

describe("getUniversalContentFields", () => {
  it("leaves out title, which is a row's match key rather than a value", () => {
    expect(getUniversalContentFields()).not.toContain("title");
  });

  it("covers google_place_id, which the universal sheet alone fills in", () => {
    expect(getUniversalContentFields()).toContain("google_place_id");
    expect(getCSVHeadersForCategory("Shopping")).not.toContain("google_place_id");
  });
});
