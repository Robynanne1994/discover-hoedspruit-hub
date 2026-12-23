import { describe, expect, it } from "vitest";
import { getEventOccurrences, getNextOccurrence, getUpcomingRecurringDates } from "./eventSchedule";

const event = {
  date: "Last Thursday of Every Month",
  recurrence: "Monthly",
  recurrence_exclusions: ["2027-01-28"],
};
const now = new Date(2026, 11, 23);
const key = (date: Date) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;

describe("recurrence exclusions", () => {
  it("fills all five places with happening dates when several are unticked", () => {
    const exclusions = ["2026-12-31", "2027-01-28"];
    expect(getUpcomingRecurringDates({ ...event, recurrence_exclusions: exclusions }, 5, now).map(key)).toEqual([
      "2027-02-25", "2027-03-25", "2027-04-29", "2027-05-27", "2027-06-24",
    ]);
  });

  it("skips unticked dates in the next five happening dates", () => {
    expect(getUpcomingRecurringDates(event, 5, now).map(key)).toEqual([
      "2026-12-31", "2027-02-25", "2027-03-25", "2027-04-29", "2027-05-27",
    ]);
  });

  it("moves the next occurrence past an unticked date", () => {
    expect(key(getNextOccurrence(event, now)!.date)).toBe("2026-12-31");
    expect(key(getNextOccurrence(event, new Date(2027, 0, 1))!.date)).toBe("2027-02-25");
  });

  it("removes unticked dates from the shared occurrence list", () => {
    const occurrences = getEventOccurrences(event, {
      from: new Date(2026, 11, 1),
      to: new Date(2027, 1, 28),
      now,
    });
    expect(occurrences.map((occurrence) => key(occurrence.date))).toEqual(["2026-12-31", "2027-02-25"]);
  });
});
