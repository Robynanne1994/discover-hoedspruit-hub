import { describe, expect, it } from "vitest";
import { adminListingCategoryNames, readListingCategoryLinks } from "./adminListingCategories";

describe("admin listing categories", () => {
  it("loads assignments beyond the response limit, even with short pages", async () => {
    const links = Array.from({ length: 1110 }, (_, i) => ({ listing_id: `listing-${i}`, category_id: "shopping" }));
    const result = await readListingCategoryLinks(async (from, to) => ({
      data: links.slice(from, Math.min(to + 1, from + 300)), error: null,
    }));
    expect(result).toEqual(links);
    expect(adminListingCategoryNames([{ id: "listing-1109" }], result, [{ id: "shopping", title: "Shopping" }]).get("listing-1109")).toEqual(["Shopping"]);
  });

  it("shows all linked categories plus the primary category without duplicates", () => {
    const names = adminListingCategoryNames(
      [{ id: "new", category_id: "shopping" }, { id: "primary-only", category_id: "shopping" }],
      [{ listing_id: "new", category_id: "shopping" }, { listing_id: "new", category_id: "garden" }],
      [{ id: "shopping", title: "Shopping" }, { id: "garden", title: "Home & Garden" }],
    );
    expect(names.get("new")).toEqual(["Shopping", "Home & Garden"]);
    expect(names.get("primary-only")).toEqual(["Shopping"]);
  });

  it("fails rather than silently displaying incomplete category assignments", async () => {
    await expect(readListingCategoryLinks(async (from) => from === 0
      ? { data: [{ listing_id: "one", category_id: "shopping" }], error: null }
      : { data: null, error: { message: "Could not load categories" } },
    )).rejects.toThrow("Could not load categories");
  });
});