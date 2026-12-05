import { describe, expect, it } from "vitest";
import { matchesTradesAfterHours, tradesAfterHoursCounts } from "./tradesAfterHours";

describe("Trades After-Hours", () => {
  it("Available After-Hours requires after_hours_available TRUE", () => {
    expect(matchesTradesAfterHours({ after_hours_available: true }, ["after_hours_available"])).toBe(true);
    for (const value of [false, null, undefined]) {
      expect(matchesTradesAfterHours({ after_hours_available: value }, ["after_hours_available"])).toBe(false);
    }
  });
  it("24hr Emergencies Availability requires emergency_24hr TRUE", () => {
    expect(matchesTradesAfterHours({ emergency_24hr: true }, ["emergency_24hr"])).toBe(true);
    for (const value of [false, null, undefined]) {
      expect(matchesTradesAfterHours({ emergency_24hr: value }, ["emergency_24hr"])).toBe(false);
    }
  });
  it("requires both flags when both options are selected", () => {
    expect(matchesTradesAfterHours({ after_hours_available: true, emergency_24hr: false }, ["after_hours_available", "emergency_24hr"])).toBe(false);
    expect(matchesTradesAfterHours({ after_hours_available: true, emergency_24hr: true }, ["after_hours_available", "emergency_24hr"])).toBe(true);
    expect(matchesTradesAfterHours({}, [])).toBe(true);
  });
  it("counts the supplied refined pool and retains zero-count options", () => {
    expect(tradesAfterHoursCounts([{ after_hours_available: true, emergency_24hr: true }, { after_hours_available: false, emergency_24hr: true }]).map((o) => o.count)).toEqual([1, 2]);
    expect(tradesAfterHoursCounts([]).map((o) => o.count)).toEqual([0, 0]);
  });
});