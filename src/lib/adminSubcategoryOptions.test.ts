import { describe, expect, it } from "vitest";
import { adminSubcategoriesForCategory, adminSubcategoryColumns, toggleAdminSubcategory } from "./adminSubcategoryOptions";

const subs = [
  { id: "4", title: "Zebra Rooms", category_id: "accommodation" },
  { id: "2", title: "Guest Houses", category_id: "accommodation" },
  { id: "unused", title: "Camping", category_id: "accommodation" },
  { id: "1", title: "Boutique Hotels", category_id: "accommodation" },
  { id: "5", title: "Massage", category_id: "wellness" },
];

describe("Admin subcategory choices", () => {
  const duplicates = [
    { id: "a", title: "Social Sports", category_id: "sports" },
    { id: "b", title: " social  sports ", category_id: "sports" },
    { id: "c", title: "SOCIAL SPORTS", category_id: "sports" },
    { id: "d", title: "Social Sports", category_id: "community" },
  ];

  it("shows each name once within its category, including case and spacing variants", () => {
    expect(adminSubcategoriesForCategory(duplicates, "sports")).toHaveLength(1);
    expect(adminSubcategoriesForCategory(duplicates, "community").map(s => s.id)).toEqual(["d"]);
  });

  it("keeps a previously selected duplicate checked without changing its saved ID", () => {
    expect(adminSubcategoriesForCategory(duplicates, "sports", ["b"]).map(s => s.id)).toEqual(["b"]);
  });

  it("unticks all aliases in this category, preserving other selections", () => {
    expect(toggleAdminSubcategory(duplicates, ["a", "b", "c", "d"], "b")).toEqual(["d"]);
  });

  it("ticks only one ID for an unselected choice", () => {
    expect(toggleAdminSubcategory(duplicates, ["d"], "a")).toEqual(["d", "a"]);
  });

  it("includes every subcategory for the category, including unused ones, sorted A–Z", () => {
    expect(adminSubcategoriesForCategory(subs, "accommodation").map((sub) => sub.title)).toEqual([
      "Boutique Hotels",
      "Camping",
      "Guest Houses",
      "Zebra Rooms",
    ]);
  });

  it("continues an A–Z list at the top of the next column instead of across rows", () => {
    const items = ["A", "B", "C", "D", "E", "F", "G"];
    expect(adminSubcategoryColumns(items)).toEqual([
      ["A", "B", "C"],
      ["D", "E", "F"],
      ["G"],
    ]);
  });
});
