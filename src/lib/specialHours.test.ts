import { describe, it, expect } from "vitest";
import { parseSpecialHours, serializeSpecialHours, specialHoursToday } from "./specialHours";
import { getHoursSchedules } from "./openHours";

describe("special hours", () => {
  it("reads the sheet format", () => {
    const { entries, invalid } = parseSpecialHours("24 Dec 2026: 08:00 - 13:00| 25 Dec 2026: Closed|bad");
    expect(entries).toEqual([{ date: "2026-12-24", hours: "08:00 - 13:00" }, { date: "2026-12-25", hours: "Closed" }]);
    expect(invalid).toEqual(["bad"]);
  });
  it("writes the sheet format", () => {
    expect(serializeSpecialHours([{ date: "2026-12-25", hours: "Closed" }, { date: "2026-12-24", hours: "08:00 - 13:00" }]))
      .toBe("24 Dec 2026: 08:00 - 13:00|25 Dec 2026: Closed");
  });
  it("applies on the matching Johannesburg date only", () => {
    const raw = "25 Dec 2026: Closed";
    expect(specialHoursToday(raw, new Date("2026-12-25T10:00:00+02:00"))).toBe("Closed");
    expect(specialHoursToday(raw, new Date("2026-12-26T10:00:00+02:00"))).toBeNull();
  });
  it("replaces today's weekday hours in every schedule", () => {
    const listing = { opening_hours: { friday: "08:00 - 17:00", monday: "08:00 - 17:00" }, special_open_hours: "25 Dec 2026: Closed" };
    const s = getHoursSchedules(listing, new Date("2026-12-25T10:00:00+02:00")); // a Friday
    expect(s[0].hours.friday).toBe("Closed");
    expect(s[0].hours.monday).toBe("08:00 - 17:00");
  });
});
