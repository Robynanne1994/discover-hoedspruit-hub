import { describe, expect, it } from "vitest";
import { exportFuelStationCsv, fuelBrand, planFuelStationImport, validateFuelStation, type FuelStation } from "./fuelStationCsv";

const station: FuelStation = { id: "existing-id", title: "Town Fuel", brand: "BP", type: "Fuel Station", area: "Hoedspruit Town", location: 'Corner, "Main" Road', distance_from_hoedspruit_km: 0.3, phone: "015 793 0000", convenience_shop: true, google_rating: 4.4, google_reviews_count: 81, google_place_id: "place", google_maps_link: "https://maps.google.com/maps?cid=123", google_status: "Open", is_active: false, created_at: "2026-12-17", image_url: "https://example.com/station.jpg" };
const SHEET = "title,brand,type,area,location,distance_from_hoedspruit_km,phone,convenience_shop,google_rating,google_reviews_count,google_place_id,google_maps_link,google_status,is_active";

describe("Fuel Stations CSV", () => {
  it("saves a blank brand as Independent", () => {
    expect(fuelBrand("")).toBe("Independent");
    expect(fuelBrand("  ")).toBe("Independent");
    expect(fuelBrand(null)).toBe("Independent");
    expect(fuelBrand(" BP ")).toBe("BP");
    const [row] = planFuelStationImport(`${SHEET}\nBosbok Gas,,Fuel Station,Hoedspruit Town,180 Panther Street,0.2,015 793 0118,,4.4,81,abc,https://maps.google.com/maps?cid=1,Open,FALSE`, []);
    expect(row.payload.brand).toBe("Independent");
  });
  it("keeps a brand that is filled in", () => {
    expect(planFuelStationImport("title,brand\nNew Fuel,TotalEnergies", [])[0].payload.brand).toBe("TotalEnergies");
  });
  it("reads the master sheet columns without IDs", () => {
    const [row] = planFuelStationImport(`${SHEET}\nBosbok Gas,,Fuel Station,Hoedspruit Town,180 Panther Street,0.2,015 793 0118,,4.4,81,abc,https://maps.google.com/maps?cid=1,Open,FALSE`, []);
    expect(row).toEqual({ id: undefined, row: 2, payload: { title: "Bosbok Gas", brand: "Independent", type: "Fuel Station", area: "Hoedspruit Town", location: "180 Panther Street", distance_from_hoedspruit_km: 0.2, phone: "015 793 0118", convenience_shop: null, google_rating: 4.4, google_reviews_count: 81, google_place_id: "abc", google_maps_link: "https://maps.google.com/maps?cid=1", google_status: "Open", is_active: false } });
  });
  it("round-trips every field through export and import", () => {
    const [row] = planFuelStationImport(exportFuelStationCsv([station]), [station]);
    const { id, created_at, image_url, ...payload } = station;
    expect(row.id).toBe(id);
    expect(row.payload).toEqual(payload);
  });
  it("matches an existing station by title and leaves omitted columns alone", () => {
    expect(planFuelStationImport("title,area\n town fuel ,", [station])[0]).toEqual({ id: station.id, row: 2, payload: { title: "town fuel", area: null } });
  });
  it("leaves the editor-managed station image unchanged during master sheet imports", () => {
    const [row] = planFuelStationImport(exportFuelStationCsv([station]), [station]);
    expect(row.payload).not.toHaveProperty("image_url");
    expect({ ...station, ...row.payload }.image_url).toBe("https://example.com/station.jpg");
    expect(exportFuelStationCsv([station]).split("\r\n")[0]).not.toContain("image_url");
  });
  it("defaults new stations to inactive", () => {
    expect(planFuelStationImport("title\nNew Fuel", [station])[0].payload).toEqual({ title: "New Fuel", is_active: false });
  });
  it("rejects bad numbers, shop values and Active values", () => {
    expect(() => planFuelStationImport("title,google_rating\nA,6", [])).toThrow("between 0 and 5");
    expect(() => planFuelStationImport("title,distance_from_hoedspruit_km\nA,near", [])).toThrow("must be a number");
    expect(() => planFuelStationImport("title,google_reviews_count\nA,1.5", [])).toThrow("whole number");
    expect(() => planFuelStationImport("title,convenience_shop\nA,maybe", [])).toThrow("TRUE, FALSE or blank");
    expect(() => planFuelStationImport("title,is_active\nA,", [])).toThrow("TRUE or FALSE");
  });
  it("rejects duplicate titles, unknown IDs and unknown columns", () => {
    expect(() => planFuelStationImport("title\nA\na", [])).toThrow("Duplicate title");
    expect(() => planFuelStationImport("id,title\nunknown,A", [station])).toThrow("ID was not found");
    expect(() => planFuelStationImport("title,owner\nA,B", [])).toThrow("Unknown columns: owner");
  });
  it("requires a title and a safe Maps link", () => {
    expect(() => validateFuelStation({ title: " " })).toThrow("Title is required");
    expect(() => validateFuelStation({ title: "A", google_maps_link: "javascript:alert(1)" })).toThrow("http or https");
  });
});
