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

describe("two sets of special hours", () => {
  const friday = new Date("2026-12-25T10:00:00+02:00");
  const listing = {
    opening_hours: { friday: "08:00 - 17:00" },
    additional_hours: [{ label: "Bar", hours: { friday: "16:00 - 23:00" } }],
    special_open_hours: "25 Dec 2026: Closed||25 Dec 2026: 18:00 - 22:00",
  };
  it("set N replaces schedule N on the special date", () => {
    const s = getHoursSchedules(listing, friday);
    expect(s[0].hours.friday).toBe("Closed");
    expect(s[1].hours.friday).toBe("18:00 - 22:00");
  });
  it("other dates keep standard hours", () => {
    const s = getHoursSchedules(listing, new Date("2027-01-01T10:00:00+02:00"));
    expect(s[0].hours.friday).toBe("08:00 - 17:00");
    expect(s[1].hours.friday).toBe("16:00 - 23:00");
  });
  it("reads and writes labels with | and sets with ||", async () => {
    const { parseSpecialHoursSets, serializeSpecialHoursSets } = await import("./specialHours");
    const sets = parseSpecialHoursSets("Kitchen|Bar", "24 Dec 2026: 08:00 - 13:00||24 Dec 2026: Closed");
    expect(sets.map((x) => x.label)).toEqual(["Kitchen", "Bar"]);
    expect(serializeSpecialHoursSets(sets)).toEqual({ labels: "Kitchen|Bar", hours: "24 Dec 2026: 08:00 - 13:00||24 Dec 2026: Closed" });
  });
});
