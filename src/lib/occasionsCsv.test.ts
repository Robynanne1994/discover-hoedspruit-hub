import { describe, it, expect } from "vitest";
import { OCCASION_COLUMNS, occasionFromCsvRow, occasionsToCsv, parseCsvText, parseOccasionDate } from "./occasionsCsv";

describe("occasionsCsv", () => {
  it("preserves occasion title capitalisation through import and export", () => {
    const title = "Christmas Eve Dinner at Kalimambo";
    const { payload } = occasionFromCsvRow({ title });
    expect(payload.title).toBe(title);
    expect(parseCsvText(occasionsToCsv([payload]))[0].title).toBe(title);
  });
  it("places menu_link_label immediately after menu_link", () => {
    const index = OCCASION_COLUMNS.findIndex((c) => c.csv === "menu_link");
    expect(OCCASION_COLUMNS[index + 1].csv).toBe("menu_link_label");
  });
  it("round-trips multiple menu links and custom titles as pipe-separated cells", () => {
    const row = { menu_link: "https://example.com/lunch|https://example.com/dinner", menu_link_label: "Lunch Menu|Dinner Menu" };
    const { payload } = occasionFromCsvRow(row);
    expect(payload).toEqual(row);
    const back = parseCsvText(occasionsToCsv([payload]))[0];
    expect(back.menu_link).toBe(row.menu_link);
    expect(back.menu_link_label).toBe("Lunch Menu|Dinner Menu");
  });
  it("keeps blank menu titles in their corresponding positions and preserves labels on older sheets", () => {
    const row = { menu_link: "https://example.com/lunch|https://example.com/dinner", menu_link_label: "|Dinner Menu" };
    const { payload } = occasionFromCsvRow(row);
    expect(parseCsvText(occasionsToCsv([payload]))[0].menu_link_label).toBe("|Dinner Menu");
    expect(occasionFromCsvRow({ menu_link: "https://example.com/lunch" }).payload).not.toHaveProperty("menu_link_label");
  });
  it("reads the sheet's date forms", () => {
    expect(parseOccasionDate("2026-12-24")).toBe("2026-12-24");
    expect(parseOccasionDate("25/12/2026")).toBe("2026-12-25");
    expect(parseOccasionDate("24 December 2026")).toBe("2026-12-24");
    expect(parseOccasionDate("-")).toBeNull();
  });
  it("splits pipes, blanks dashes and round-trips", () => {
    const { payload } = occasionFromCsvRow({ title: "Xmas Lunch", tag: "Food & Drink|Christmas", price_child: "-", is_active: "TRUE", start_date: "2026-12-25" });
    expect(payload).toMatchObject({ tags: ["Food & Drink", "Christmas"], price_child: null, is_active: true });
    const back = parseCsvText(occasionsToCsv([payload]))[0];
    expect(back.tag).toBe("Food & Drink|Christmas");
    expect(back.is_active).toBe("TRUE");
  });
});
