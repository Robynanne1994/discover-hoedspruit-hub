import { describe, expect, it } from "vitest";
import { atmMapsHref, groupAtmsByArea, type PublicAtm } from "./atms";

const atm = (overrides: Partial<PublicAtm>): PublicAtm => ({
  id: "1",
  bank: "Capitec",
  address: "Pick n Pay Centre",
  area: "Hoedspruit",
  google_place_id: null,
  google_maps_link: "https://maps.google.com/?cid=123",
  ...overrides,
});

describe("public ATM guide", () => {
  it("puts Hoedspruit Town first, Driehoek second, other areas A to Z, and rows in address then bank order", () => {
    const groups = groupAtmsByArea([
      atm({ id: "k", area: "Kampersrus", bank: "Capitec", address: "Fuel Station" }),
      atm({ id: "h3", bank: "FNB", address: "Spar Centre" }),
      atm({ id: "d", area: "Driehoek", bank: "Capitec", address: "1 Driehoek Road" }),
      atm({ id: "h2", bank: "Capitec", address: "Pick n Pay Centre" }),
      atm({ id: "h1", bank: "Absa", address: "Pick n Pay Centre" }),
    ]);

    expect(groups.map((group) => group.area)).toEqual(["HOEDSPRUIT TOWN", "Driehoek", "Kampersrus"]);
    expect(groups[0].rows.map((row) => [row.title, row.meta])).toEqual([
      ["Absa", "Pick n Pay Centre"],
      ["Capitec", "Pick n Pay Centre"],
      ["FNB", "Spar Centre"],
    ]);
  });

  it("uses the Maps link first and falls back to an encoded Place ID", () => {
    expect(atmMapsHref(atm({ google_maps_link: " https://maps.google.com/?cid=456 ", google_place_id: "abc123" })))
      .toBe("https://maps.google.com/?cid=456");
    expect(atmMapsHref(atm({ google_maps_link: null, google_place_id: "abc /123" })))
      .toBe("https://www.google.com/maps/place/?q=place_id:abc%20%2F123");
  });

  it("uses the Place ID when a stored link is invalid and returns no action without either", () => {
    expect(atmMapsHref(atm({ google_maps_link: "javascript:alert(1)", google_place_id: "safe-id" })))
      .toBe("https://www.google.com/maps/place/?q=place_id:safe-id");
    expect(atmMapsHref(atm({ google_maps_link: null, google_place_id: null }))).toBeNull();
  });
});
