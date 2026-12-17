import { describe, expect, it } from "vitest";
import { atmBankOptions, atmPageGroups, atmBanks, atmMapsHref, filterAtmsByBank, groupAtmsByArea, type PublicAtm } from "./atms";

const atm = (overrides: Partial<PublicAtm>): PublicAtm => ({
  id: "1",
  atm_name: "Capitec ATM",
  bank: "Capitec",
  address: "Pick n Pay Centre",
  area: "Hoedspruit",
  google_place_id: null,
  google_maps_link: "https://maps.google.com/?cid=123",
  ...overrides,
});

describe("public ATM guide", () => {
  it("counts all active-query rows and each bank before any bank filter", () => {
    expect(atmBankOptions([atm({ bank: "FNB" }), atm({ bank: "Absa" }), atm({ bank: "FNB" })]))
      .toEqual([{ label: "All", value: "", count: 3 }, { label: "Absa", value: "Absa", count: 1 }, { label: "FNB", value: "FNB", count: 2 }]);
  });

  it("adds ATM name, bank, address and matched image only to the ATM page rows", () => {
    const rows = [atm({ atm_name: "Capitec Main Road" })];
    const row = atmPageGroups(rows, [{ bank: "CAPITEC", image_url: "https://example.com/capitec.png" }])[0].rows[0];
    expect(row).toMatchObject({ title: "Capitec Main Road", bank: "Capitec", meta: "Pick n Pay Centre", imageUrl: "https://example.com/capitec.png", href: "https://maps.google.com/?cid=123" });
    expect(groupAtmsByArea(rows)[0].rows[0]).toEqual({ id: "1", title: "Capitec", meta: "Pick n Pay Centre", href: "https://maps.google.com/?cid=123" });
  });

  it("offers unique banks A to Z and All keeps every active-query row", () => {
    const rows = [atm({ bank: "FNB" }), atm({ bank: "Absa" }), atm({ bank: "FNB" })];
    expect(atmBanks(rows)).toEqual(["Absa", "FNB"]);
    expect(filterAtmsByBank(rows, "")).toEqual(rows);
    expect(filterAtmsByBank(rows, "Absa")).toEqual([rows[1]]);
  });

  it("uses Hoedspruit then A to Z on the ATM page and hides areas empty after bank filtering", () => {
    const rows = [atm({ area: "Driehoek", bank: "FNB" }), atm({ area: "Acornhoek" }), atm({})];
    expect(groupAtmsByArea(rows, "alphabetical").map((g) => g.area))
      .toEqual(["HOEDSPRUIT TOWN", "Acornhoek", "Driehoek"]);
    expect(groupAtmsByArea(filterAtmsByBank(rows, "Capitec"), "alphabetical").map((g) => g.area))
      .toEqual(["HOEDSPRUIT TOWN", "Acornhoek"]);
  });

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
