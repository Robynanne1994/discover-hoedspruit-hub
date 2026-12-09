import { describe, it, expect } from "vitest";
import { occasionFromCsvRow, occasionsToCsv, parseCsvText, parseOccasionDate } from "./occasionsCsv";

describe("occasionsCsv", () => {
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
