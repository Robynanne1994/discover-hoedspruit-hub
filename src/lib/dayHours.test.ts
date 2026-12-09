import { describe, it, expect } from "vitest";
import { joinDayHours, splitDayHours } from "./dayHours";

describe("one day's hours cell", () => {
  it("splits a time range into an opens and a closes value", () => {
    expect(splitDayHours("08:00 - 17:00")).toEqual({ open: "08:00", close: "17:00" });
    expect(splitDayHours("08:00-17:00")).toEqual({ open: "08:00", close: "17:00" });
    expect(splitDayHours("9.30 – 22:00")).toEqual({ open: "9.30", close: "22:00" });
  });

  it("keeps any other wording in the opens box", () => {
    expect(splitDayHours("Closed")).toEqual({ open: "Closed", close: "" });
    expect(splitDayHours("Always Open")).toEqual({ open: "Always Open", close: "" });
    expect(splitDayHours("")).toEqual({ open: "", close: "" });
  });

  it("writes the range back the way the app stores it", () => {
    expect(joinDayHours("08:00", "17:00")).toBe("08:00 - 17:00");
    expect(joinDayHours("Closed", "")).toBe("Closed");
    expect(joinDayHours("", "")).toBe("");
    expect(joinDayHours("", "17:00")).toBe("17:00");
  });

  it("round-trips a day a manager has typed", () => {
    for (const raw of ["08:00 - 17:00", "Closed", "Always Open", "08:00 - 17:00 ", ""]) {
      const parts = splitDayHours(raw);
      expect(joinDayHours(parts.open, parts.close)).toBe(raw.trim());
    }
  });
});
