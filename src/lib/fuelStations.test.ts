import { describe, expect, it } from "vitest";
import { fuelBrandLabel, fuelDistanceLabel, fuelStationGroups, fuelStationMapsHref, fuelStationTelHref, type PublicFuelStation } from "./fuelStations";

const station = (over: Partial<PublicFuelStation>): PublicFuelStation => ({
  id: over.title ?? "id", title: "Station", brand: "Engen", area: "Hoedspruit Town", location: "Main Road",
  distance_from_hoedspruit_km: 1, phone: "015 793 0000", google_maps_link: "https://maps.app.goo.gl/abc", ...over,
});

describe("fuel station groups", () => {
  it("puts Hoedspruit Town first and every other area together, nearest first", () => {
    const groups = fuelStationGroups([
      station({ title: "Klaserie", area: "Klaserie", distance_from_hoedspruit_km: 25 }),
      station({ title: "Far Town", distance_from_hoedspruit_km: 1.5 }),
      station({ title: "Kampersrus", area: "Kampersrus", distance_from_hoedspruit_km: 18 }),
      station({ title: "Near Town", distance_from_hoedspruit_km: 0.2 }),
    ]);
    expect(groups.map((group) => [group.label, group.stations.map((s) => s.title)])).toEqual([
      ["HOEDSPRUIT TOWN", ["Near Town", "Far Town"]],
      ["SURROUNDING AREAS", ["Kampersrus", "Klaserie"]],
    ]);
  });

  it("hides a group that has no stations", () => {
    expect(fuelStationGroups([station({ area: "Acornhoek" })]).map((group) => group.label)).toEqual(["SURROUNDING AREAS"]);
    expect(fuelStationGroups([])).toEqual([]);
  });
});

describe("fuel station lines", () => {
  it("writes the distance with no space before km", () => {
    expect(fuelDistanceLabel(0.2)).toBe("0.2km from town");
    expect(fuelDistanceLabel("12.0")).toBe("12km from town");
    expect(fuelDistanceLabel(null)).toBeNull();
  });

  it("shows Independent for a blank brand", () => {
    expect(fuelBrandLabel(" ")).toBe("Independent");
    expect(fuelBrandLabel("Shell")).toBe("Shell");
  });
});

describe("fuel station actions", () => {
  it("opens the stored Maps link, or a Maps search of title and location without one", () => {
    expect(fuelStationMapsHref(station({}))).toBe("https://maps.app.goo.gl/abc");
    expect(fuelStationMapsHref(station({ title: "Bosbok Fuel", location: "R40, Hoedspruit", google_maps_link: "" })))
      .toBe("https://www.google.com/maps/search/?api=1&query=Bosbok%20Fuel%20R40%2C%20Hoedspruit");
  });

  it("has no Call link without a phone number", () => {
    expect(fuelStationTelHref("015 793 1234")).toBe("tel:0157931234");
    expect(fuelStationTelHref("")).toBeNull();
    expect(fuelStationTelHref(null)).toBeNull();
  });
});
