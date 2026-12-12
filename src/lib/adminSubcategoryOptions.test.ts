import { describe, expect, it } from "vitest";
import { adminSubcategoriesForCategory, adminSubcategoryColumns } from "./adminSubcategoryOptions";

const subs = [
  { id: "4", title: "Zebra Rooms", category_id: "accommodation" },
  { id: "2", title: "Guest Houses", category_id: "accommodation" },
  { id: "unused", title: "Camping", category_id: "accommodation" },
  { id: "1", title: "Boutique Hotels", category_id: "accommodation" },
  { id: "5", title: "Massage", category_id: "wellness" },
];

describe("Admin subcategory choices", () => {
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
