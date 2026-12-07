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
      .toBe("25 Dec 2026: Closed|24 Dec 2026: 08:00 - 13:00");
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

describe("special hours cards on the listing page", () => {
  const today = new Date("2026-12-07T10:00:00+02:00"); // 7 Dec 2026 in Johannesburg
  it("keeps today and every later date", async () => {
    const { upcomingSpecialHoursSets } = await import("./specialHours");
    const sets = upcomingSpecialHoursSets(
      "Festive",
      "02 Dec 2026: 08:00 - 14:00|07 Dec 2026: Closed|08 Dec 2026: Closed",
      today,
    );
    expect(sets).toHaveLength(1);
    expect(sets[0].entries.map((e) => e.date)).toEqual(["2026-12-07", "2026-12-08"]);
  });
  it("drops the card once the last date has passed", async () => {
    const { upcomingSpecialHoursSets } = await import("./specialHours");
    expect(
      upcomingSpecialHoursSets("Festive", "02 Dec 2026: 08:00 - 14:00|06 Dec 2026: Closed", today),
    ).toEqual([]);
  });
  it("drops only the set whose dates have passed", async () => {
    const { upcomingSpecialHoursSets } = await import("./specialHours");
    const sets = upcomingSpecialHoursSets(
      "Kitchen|Bar",
      "06 Dec 2026: Closed||24 Dec 2026: 18:00 - 22:00",
      today,
    );
    expect(sets.map((s) => s.label)).toEqual(["Bar"]);
  });
  it("leads the tab only when today is one of the dates", async () => {
    const { upcomingSpecialHoursSets, specialHoursCover } = await import("./specialHours");
    const covered = upcomingSpecialHoursSets("Festive", "07 Dec 2026: 08:00 - 14:00|24 Dec 2026: Closed", today);
    expect(specialHoursCover(covered, "2026-12-07")).toBe(true);
    const later = upcomingSpecialHoursSets("Festive", "24 Dec 2026: Closed", today);
    expect(specialHoursCover(later, "2026-12-07")).toBe(false);
  });
  it("names the special hours running today for the everyday card", async () => {
    const { upcomingSpecialHoursSets, specialHoursTitleCovering } = await import("./specialHours");
    const asCards = (raw: unknown) =>
      upcomingSpecialHoursSets("Private Function", raw, today)
        .map((s) => ({ title: s.label || "Special Hours", entries: s.entries }));
    expect(specialHoursTitleCovering(asCards("07 Dec 2026: 09:00 - 16:00"), "2026-12-07")).toBe("Private Function");
    expect(specialHoursTitleCovering(asCards("24 Dec 2026: Closed"), "2026-12-07")).toBe(null);
  });
});

import { parseSpecialHours as _p, serializeSpecialHours as _s, expandSpecialHours as _e } from "./specialHours";
describe("special hours date ranges", () => {
  it("reads and writes a same-month range as '21 - 23 Dec 2026'", () => {
    const { entries } = _p("21 - 23 Dec 2026: Closed");
    expect(entries).toEqual([{ date: "2026-12-21", endDate: "2026-12-23", hours: "Closed" }]);
    expect(_s(entries)).toBe("21 - 23 Dec 2026: Closed");
  });
  it("handles ranges across months and years", () => {
    expect(_s(_p("28 Nov - 03 Dec 2026: Closed").entries)).toBe("28 Nov - 03 Dec 2026: Closed");
    expect(_s(_p("30 Dec 2026 - 02 Jan 2027: Closed").entries)).toBe("30 Dec 2026 - 02 Jan 2027: Closed");
  });
  it("expands a range into every day for the listing page", () => {
    expect(_e(_p("21 - 23 Dec 2026: Closed").entries).map((e) => e.date)).toEqual(["2026-12-21", "2026-12-22", "2026-12-23"]);
  });
  it("keeps the editor's order when saving", () => {
    expect(_s([{ date: "2026-12-25", hours: "Closed" }, { date: "2026-12-24", hours: "08:00 - 13:00" }])).toBe("25 Dec 2026: Closed|24 Dec 2026: 08:00 - 13:00");
  });
});
