import { describe, it, expect } from "vitest";
import { listingMenus, menuCardTitle } from "./listingMenus";

describe("listingMenus", () => {
  it("pairs labels with links in order", () => {
    expect(listingMenus(["https://a.co/m.pdf", "https://b.co"], ["Lunch", "Dinner"])).toEqual([
      { label: "Lunch", href: "https://a.co/m.pdf" },
      { label: "Dinner", href: "https://b.co" },
    ]);
  });
  it("falls back to Menu and skips blanks", () => {
    expect(listingMenus(["", "https://b.co"], ["x", "-"])).toEqual([{ label: "Menu", href: "https://b.co" }]);
  });
  it("titles the card by count", () => {
    expect(menuCardTitle(1)).toBe("Menu");
    expect(menuCardTitle(2)).toBe("Menus");
  });
});
