import { describe, expect, it } from "vitest";
import { calendarWeekend, eventMatchesTimeFrame, recurringTimeFrameOccurrence, formatDateRange, getTimeFrameRange, timeFrameHeading } from "./eventTimeFrames";

// Fixed "today" so the dates never drift with the real clock.
const WED_4_NOV = new Date(2026, 10, 4); // Wed 4 Nov 2026

describe("happening recurrence time frames", () => {
  const today = new Date(2026, 11, 23);
  const monthly = { date: "Last Thursday of Every Month", recurrence: "Monthly" };
  it.each([
    ["today", false], ["this-week", false], ["this-weekend", false],
    ["this-month", true], ["this-year", true], ["next-year", true], ["all", true],
  ])("matches %s only when a happening date falls in that period", (filter, expected) => {
    expect(eventMatchesTimeFrame(monthly, filter, today)).toBe(expected);
  });
  it("removes an unticked month-end from this month and year, but keeps next year and All", () => {
    const event = { ...monthly, recurrence_exclusions: ["2026-12-31"] };
    expect(eventMatchesTimeFrame(event, "this-month", today)).toBe(false);
    expect(eventMatchesTimeFrame(event, "this-year", today)).toBe(false);
    expect(eventMatchesTimeFrame(event, "next-year", today)).toBe(true);
    expect(eventMatchesTimeFrame(event, "all", today)).toBe(true);
  });
  it("checks later occurrences in a weekend, not just the next occurrence", () => {
    const event = { date: "Every Day", recurrence: "Daily", recurrence_exclusions: ["2026-12-25"] };
    expect(eventMatchesTimeFrame(event, "this-weekend", today)).toBe(true);
    expect(eventMatchesTimeFrame({ ...event, recurrence_exclusions: ["2026-12-25", "2026-12-26", "2026-12-27"] }, "this-weekend", today)).toBe(false);
  });
  it("skips today's unticked date and every unticked date in this week", () => {
    const event = { date: "Every Day", recurrence: "Daily", recurrence_exclusions: [23, 24, 25, 26, 27].map((d) => `2026-12-${d}`) };
    expect(eventMatchesTimeFrame(event, "today", today)).toBe(false);
    expect(eventMatchesTimeFrame(event, "this-week", today)).toBe(false);
    expect(eventMatchesTimeFrame(event, "this-month", today)).toBe(true);
  });
  it("does not count an excluded past occurrence", () => {
    expect(eventMatchesTimeFrame(monthly, "past", today)).toBe(true);
    expect(eventMatchesTimeFrame({ ...monthly, recurrence_exclusions: ["2026-11-26"] }, "past", today)).toBe(false);
  });
  it("displays a happening date inside the selected year or weekend", () => {
    expect(recurringTimeFrameOccurrence(monthly, "next-year", today)?.date).toEqual(new Date(2027, 0, 28));
    const event = { date: "Every Day", recurrence: "Daily", recurrence_exclusions: ["2026-12-25"] };
    expect(recurringTimeFrameOccurrence(event, "this-weekend", today)?.date).toEqual(new Date(2026, 11, 26));
  });
  it("preserves dated and undated non-recurring event matching", () => {
    expect(eventMatchesTimeFrame({ _parsed: today }, "today", today)).toBe(true);
    expect(eventMatchesTimeFrame({ _parsed: null }, "all", today)).toBe(true);
    expect(eventMatchesTimeFrame({ _parsed: null }, "this-month", today)).toBe(false);
  });
});

const heading = (filter: string, today: Date = WED_4_NOV) => timeFrameHeading(filter, today);

describe("events time-frame headings", () => {
  it("says Today's date with the year, without the word Today", () => {
    expect(heading("today")).toBe("4 Nov 2026");
  });

  it("spells This Week from Monday to Sunday", () => {
    expect(heading("this-week")).toBe("2-8 Nov 2026");
  });

  it("spells This Weekend from Friday to Sunday", () => {
    expect(heading("this-weekend")).toBe("6-8 Nov 2026");
  });

  it("keeps the weekend's own days when pressed mid-weekend", () => {
    expect(heading("this-weekend", new Date(2026, 10, 7))).toBe("6-8 Nov 2026"); // Sat
    expect(heading("this-weekend", new Date(2026, 10, 8))).toBe("6-8 Nov 2026"); // Sun
  });

  it("names the month and year for This Month", () => {
    expect(heading("this-month")).toBe("Nov 2026");
  });

  it("names the year alone for This Year and Next Year", () => {
    expect(heading("this-year")).toBe("2026");
    expect(heading("next-year")).toBe("2027");
  });

  it("spells the past window in short months, oldest day to yesterday", () => {
    expect(heading("past")).toBe("4 Oct - 3 Nov 2026");
  });

  it("shortens the month on every pill's heading", () => {
    expect(heading("today")).toBe("4 Nov 2026");
    expect(heading("this-week")).toBe("2-8 Nov 2026");
    expect(heading("this-weekend")).toBe("6-8 Nov 2026");
    expect(heading("this-month")).toBe("Nov 2026");
    expect(heading("past")).toBe("4 Oct - 3 Nov 2026");
    expect(heading("today").includes("November")).toBe(false);
  });

  it("leaves a pill with no dates of its own as plain Events", () => {
    expect(heading("all")).toBe("Events");
    expect(heading("nonsense")).toBe("Events");
    expect(getTimeFrameRange("all", WED_4_NOV)).toBeNull();
  });

  it("repeats the month when a week crosses the end of it", () => {
    expect(heading("this-week", new Date(2026, 10, 30))).toBe("30 Nov - 6 Dec 2026");
  });

  it("repeats the year when a week crosses the end of it", () => {
    expect(heading("this-week", new Date(2026, 11, 31))).toBe("28 Dec 2026 - 3 Jan 2027");
  });

  it("repeats the year for a past window that crosses it", () => {
    expect(heading("past", new Date(2026, 0, 15))).toBe("15 Dec 2025 - 14 Jan 2026");
  });

  it("writes the month in full only when asked to", () => {
    expect(
      formatDateRange({ start: new Date(2026, 10, 4), end: new Date(2026, 10, 4) }, { shortMonth: false })
    ).toBe("4 November 2026");
  });
});

describe("calendarWeekend", () => {
  it("runs Friday to Sunday whichever day it is", () => {
    const { start, end } = calendarWeekend(WED_4_NOV);
    expect(start.getDay()).toBe(5); // Friday 6 Nov
    expect(end.getDay()).toBe(0); // Sunday 8 Nov
    expect(formatDateRange({ start, end })).toBe("6-8 Nov 2026");
  });

  it("holds the whole of Sunday, so late events still count", () => {
    const { end } = calendarWeekend(WED_4_NOV);
    expect(end.getHours()).toBe(23);
    expect(end.getMinutes()).toBe(59);
  });
});
