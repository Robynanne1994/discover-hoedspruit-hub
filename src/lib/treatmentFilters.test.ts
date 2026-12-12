import { describe, expect, it } from "vitest";
import { addTreatmentChoice, matchesTreatmentFilters, treatmentChoiceOptions, treatmentFilterOptions, treatmentLabels } from "./treatmentFilters";

describe("Wellness & Beauty treatment filters", () => {
  it("reads pipe-separated labels without changing words within a treatment", () => {
    expect([...treatmentLabels({ treatment_filters: ["Massage|Facials|Hot Stone Massage"] }).values()])
      .toEqual(["Massage", "Facials", "Hot Stone Massage"]);
  });
  it("matches any selected treatment case-insensitively and excludes unpopulated listings", () => {
    expect(matchesTreatmentFilters({ treatment_filters: ["Massage", "Facials"] }, ["facials"])).toBe(true);
    expect(matchesTreatmentFilters({ treatment_filters: ["Massage"] }, ["Facials", "massage"])).toBe(true);
    expect(matchesTreatmentFilters({ treatment_filters: ["Massage"] }, ["Facials"])).toBe(false);
    expect(matchesTreatmentFilters({ treatment_filters: null }, ["Massage"])).toBe(false);
    expect(matchesTreatmentFilters({}, [])).toBe(true);
  });
  it("counts each listing once per treatment and uses only the refined pool", () => {
    const all = [
      { treatment_filters: ["Massage", "massage", "Facials"] },
      { treatment_filters: ["Massage", "Waxing"] },
      { treatment_filters: null },
    ];
    expect(treatmentFilterOptions(all, all)).toEqual([
      { key: "facials", label: "Facials", count: 1 },
      { key: "massage", label: "Massage", count: 2 },
      { key: "waxing", label: "Waxing", count: 1 },
    ]);
    expect(treatmentFilterOptions(all, [all[0]])).toEqual([
      { key: "facials", label: "Facials", count: 1 },
      { key: "massage", label: "Massage", count: 1 },
      { key: "waxing", label: "Waxing", count: 0 },
    ]);
  });

  it("offers saved filters alphabetically and carries a new custom value into the shared choices", () => {
    const saved = [
      { treatment_filters: ["Waxing", "Massage"] },
      { treatment_filters: ["Facials", "massage"] },
    ];
    expect(treatmentChoiceOptions(saved)).toEqual([
      { key: "facials", label: "Facials" },
      { key: "massage", label: "Massage" },
      { key: "waxing", label: "Waxing" },
    ]);
    expect(treatmentChoiceOptions(saved, ["Hot Stone Massage"])).toContainEqual({
      key: "hot stone massage",
      label: "Hot Stone Massage",
    });
  });

  it("adds a selected treatment once, ignoring case-only duplicates", () => {
    expect(addTreatmentChoice(["Massage"], "Facials")).toEqual(["Massage", "Facials"]);
    expect(addTreatmentChoice(["Massage"], "massage")).toEqual(["Massage"]);
  });
});