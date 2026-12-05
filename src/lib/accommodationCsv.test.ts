import { describe, expect, it } from "vitest";
import {
  accommodationPriceForExport,
  formatAccommodationPrice,
  normalizeAccommodationPriceRange,
  normalizeSelfCatering,
  selfCateringForExport,
  isRetiredAccommodationSubcategory,
} from "./accommodationCsv";

describe("accommodation CSV values", () => {
  it("formats plain nightly prices as rand with comma thousands separators", () => {
    expect(formatAccommodationPrice("2000")).toBe("R2,000");
    expect(formatAccommodationPrice("4400")).toBe("R4,400");
  });

  it("exports formatted nightly prices as plain numbers", () => {
    expect(accommodationPriceForExport("R2,000")).toBe("2000");
  });

  it("normalises every supported price range regardless of capitalisation", () => {
    expect(normalizeAccommodationPriceRange("Budget")).toBe("Budget");
    expect(normalizeAccommodationPriceRange("LUXURY")).toBe("Luxury");
    expect(normalizeAccommodationPriceRange("Mid-Range")).toBe("Mid-range");
    expect(normalizeAccommodationPriceRange("mid-range")).toBe("Mid-range");
  });

  it("accepts only TRUE, FALSE or BOTH for self_catering", () => {
    expect(normalizeSelfCatering("true")).toBe("TRUE");
    expect(normalizeSelfCatering("False")).toBe("FALSE");
    expect(normalizeSelfCatering("both")).toBe("BOTH");
    expect(normalizeSelfCatering("yes")).toBeNull();
    expect(normalizeSelfCatering("")).toBeNull();
  });

  it("exports canonical self_catering values", () => {
    expect(selfCateringForExport("BOTH")).toBe("BOTH");
    expect(selfCateringForExport("invalid")).toBe("");
  });

  it("retires Exclusive Use and Self-Catering only as Accommodation subcategories", () => {
    expect(isRetiredAccommodationSubcategory("Accommodation", "Exclusive Use")).toBe(true);
    expect(isRetiredAccommodationSubcategory("Accommodation", "Self-Catering")).toBe(true);
    expect(isRetiredAccommodationSubcategory("Accommodation", "Lodge")).toBe(false);
    expect(isRetiredAccommodationSubcategory("Shopping", "Self-Catering")).toBe(false);
  });
});