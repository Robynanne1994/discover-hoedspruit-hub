import { describe, it, expect } from "vitest";
import { SPECIAL_AUDIENCE_OPTIONS, specialAudience, specialAudienceCsvPatch, specialAudienceToCsv, specialMatchesAudience, countSpecialAudiences } from "./specialAudience";

describe("special audiences", () => {
  it("offers no All option and counts every special under Any", () => {
    const rows = [{ whos_it_for: ["Kids"] }, { whos_it_for: null }];
    const counts = countSpecialAudiences(rows);
    expect(counts.some((option) => option.key === "all" || option.label === "All")).toBe(false);
    expect(counts).toContainEqual({ key: "any", label: "Any", count: 2 });
  });
  it("matches named audiences and counts each special once", () => {
    const rows = [{ whos_it_for: ["Kids", "Kids", "Families"] }, { whos_it_for: null }];
    expect(specialMatchesAudience(["Newly Weds"], "Newlyweds")).toBe(true);
    expect(specialMatchesAudience(["Seniors"], "Kids")).toBe(false);
    expect(countSpecialAudiences(rows)).toContainEqual({ key: "Kids", label: "Kids", count: 1 });
  });
  it("offers Newlyweds and normalises legacy stored and CSV selections", () => {
    expect(SPECIAL_AUDIENCE_OPTIONS).toContain("Newlyweds");
    expect(specialAudience(["Newly Weds", "Newlyweds"])).toEqual(["Newlyweds"]);
    expect(specialAudienceToCsv(["Newly Weds"])).toBe("Newlyweds");
    expect(specialAudienceCsvPatch({ whos_it_for: "Newly Weds" })).toEqual({ whos_it_for: ["Newlyweds"] });
  });
  it("offers South African Residents and normalises the legacy Only spelling", () => {
    expect(SPECIAL_AUDIENCE_OPTIONS).toContain("South African Residents");
    expect(SPECIAL_AUDIENCE_OPTIONS).not.toContain("South African Residents Only");
    expect(specialAudience("south african residents only")).toEqual(["South African Residents"]);
    expect(specialAudience("South African Residents")).toEqual(["South African Residents"]);
    expect(specialMatchesAudience(["South African Residents Only"], "South African Residents")).toBe(true);
  });
  it("accepts the requested audiences and multiple choices", () => {
    expect(specialAudience("Kids|Families|Seniors|Couples")).toEqual(["Kids", "Families", "Seniors", "Couples"]);
  });
  it("normalises repeated choices while keeping other audiences", () => {
    expect(specialAudience("kids | Kids | Adults")).toEqual(["Kids", "Adults"]);
  });
  it("exports and reads multiple choices without loss", () => {
    expect(specialAudienceToCsv(["Kids", "Families"])).toBe("Kids|Families");
    expect(specialAudience(specialAudienceToCsv(["Kids", "Families"]))).toEqual(["Kids", "Families"]);
  });
  it("omits empty audience details", () => {
    expect(specialAudience(null)).toEqual([]);
    expect(specialAudience("  ")).toEqual([]);
  });
  it("preserves stored choices when an older CSV has no audience column", () => {
    expect(specialAudienceCsvPatch({ title: "Deal" })).toEqual({});
  });
  it("clears an explicitly blank CSV audience", () => {
    expect(specialAudienceCsvPatch({ whos_it_for: "" })).toEqual({ whos_it_for: null });
  });
});