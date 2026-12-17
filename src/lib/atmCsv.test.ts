import { describe, expect, it } from "vitest";
import { exportAtmCsv, planAtmImport, validateAtm, type Atm } from "./atmCsv";
const atm: Atm = { id: "existing-id", bank: "Bank", atm_name: "Town ATM", host_listing: "Shop", address: 'Street, "Centre"', area: "Town", google_place_id: "place", google_maps_link: "https://maps.google.com/maps?cid=123", is_active: false, created_at: "2026-12-17" };
describe("ATM CSV", () => {
  it("round-trips every spreadsheet field with an ID and FALSE", () => {
    const [row] = planAtmImport(exportAtmCsv([atm]), [atm]);
    expect(row.id).toBe(atm.id);
    const { id, created_at, ...payload } = atm;
    expect(row.payload).toEqual(payload);
  });
  it("accepts the original master sheet without IDs and matches by name", () => {
    expect(planAtmImport("bank,atm_name,is_active\nBank, town ATM ,TRUE", [atm])[0]).toMatchObject({ id: atm.id, payload: { is_active: true } });
  });
  it("uses ID to allow renaming", () => {
    expect(planAtmImport("id,bank,atm_name\nexisting-id,Bank,New name", [atm])[0].id).toBe(atm.id);
  });
  it("preserves omitted fields and clears blank optional fields", () => {
    expect(planAtmImport("bank,atm_name,area\nBank,Town ATM,", [atm])[0].payload).toEqual({ bank: "Bank", atm_name: "Town ATM", area: null });
  });
  it("defaults new ATMs to inactive without deleting absent records", () => {
    const plan = planAtmImport("bank,atm_name\nBank,New ATM", [atm]);
    expect(plan).toEqual([{ id: undefined, row: 2, payload: { bank: "Bank", atm_name: "New ATM", is_active: false } }]);
  });
  it.each(["", "yes", "0"])("rejects invalid Active value %s", value => {
    expect(() => planAtmImport(`bank,atm_name,is_active\nBank,Town ATM,${value}`, [atm])).toThrow("TRUE or FALSE");
  });
  it("rejects duplicate names", () => {
    expect(() => planAtmImport("bank,atm_name\nBank,New\nBank,new", [])).toThrow("Duplicate ATM name");
  });
  it("rejects unknown IDs", () => {
    expect(() => planAtmImport("id,bank,atm_name\nunknown,Bank,New", [atm])).toThrow("ID was not found");
  });
  it("rejects ambiguous names", () => {
    expect(() => planAtmImport("bank,atm_name\nBank,Town ATM", [atm, { ...atm, id: "second" }])).toThrow("Use its exported ID");
  });
  it("requires bank and ATM name", () => {
    expect(() => validateAtm({ bank: "", atm_name: "New" })).toThrow("Bank is required");
    expect(() => validateAtm({ bank: "Bank", atm_name: " " })).toThrow("ATM name is required");
  });
  it("rejects unsafe Maps links", () => {
    expect(() => validateAtm({ bank: "Bank", atm_name: "ATM", google_maps_link: "javascript:alert(1)" })).toThrow("http or https");
  });
  it("rejects malformed and unfinished CSV", () => {
    expect(() => planAtmImport('bank,atm_name\nBank,"New', [])).toThrow("unfinished");
    expect(() => planAtmImport("bank,atm_name\nBank,New,extra", [])).toThrow("Column count");
  });
});