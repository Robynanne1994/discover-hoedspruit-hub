import { describe, expect, it } from "vitest";
import { sortAdminListings } from "./adminListingOrder";

describe("sortAdminListings", () => {
  it("keeps every inactive listing above active listings, preserving each group's order", () => {
    const rows = [
      { title: "New active", is_active: true },
      { title: "New inactive", is_active: false },
      { title: "Old active", is_active: true },
      { title: "Old inactive", is_active: false },
    ];
    expect(sortAdminListings(rows).map((row) => row.title)).toEqual([
      "New inactive", "Old inactive", "New active", "Old active",
    ]);
    expect(rows[0].title).toBe("New active");
  });

  it("moves a newly activated listing below all remaining inactive listings", () => {
    const rows = [
      { title: "Activated listing", is_active: false },
      { title: "Still inactive", is_active: false },
      { title: "Already active", is_active: true },
    ];
    rows[0].is_active = true;
    expect(sortAdminListings(rows).map((row) => row.title)).toEqual([
      "Still inactive", "Activated listing", "Already active",
    ]);
  });

  it("treats only explicit false as inactive, matching the table switches", () => {
    expect(sortAdminListings([
      { title: "Missing" },
      { title: "Null", is_active: null },
      { title: "Inactive", is_active: false },
    ]).map((row) => row.title)).toEqual(["Inactive", "Missing", "Null"]);
  });
});