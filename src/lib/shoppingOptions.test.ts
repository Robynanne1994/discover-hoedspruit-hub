import { describe, expect, it } from "vitest";
import { matchesShoppingOptions, shoppingOptionCounts } from "./shoppingOptions";

describe("Shopping Options", () => {
  it("Any includes true, false and unknown in-store values", () => {
    for (const value of [true, false, null]) {
      expect(matchesShoppingOptions({ "shop_in-store": value }, [])).toBe(true);
    }
  });
  it("Shop In-Store matches only TRUE", () => {
    expect(matchesShoppingOptions({ "shop_in-store": true }, ["shop_in-store"])).toBe(true);
    expect(matchesShoppingOptions({ "shop_in-store": false }, ["shop_in-store"])).toBe(false);
    expect(matchesShoppingOptions({ "shop_in-store": null }, ["shop_in-store"])).toBe(false);
  });
  it("keeps all three options even with zero matching listings", () => {
    expect(shoppingOptionCounts([]).map(({ key, count }) => [key, count])).toEqual([
      ["shop_in-store", 0], ["order_online", 0], ["delivery_available", 0],
    ]);
  });
  it("counts only matching listings from the supplied refined pool", () => {
    expect(shoppingOptionCounts([
      { "shop_in-store": true, order_online: false, delivery_available: true },
      { "shop_in-store": false, order_online: true, delivery_available: true },
    ]).map(({ count }) => count)).toEqual([1, 1, 2]);
  });
});