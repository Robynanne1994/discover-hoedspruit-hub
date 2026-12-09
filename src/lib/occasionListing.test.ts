import { describe, it, expect } from "vitest";
import { effectiveListingTab, occasionDeadlineLine, occasionTimeLine, tabIncludes, toOccasionItem, visibleOccasions } from "./occasionListing";

describe("occasionListing", () => {
  it("hides the Occasions tab and shows events only when none are upcoming", () => {
    expect(effectiveListingTab("all", false)).toBe("events");
    expect(effectiveListingTab("occasions", false)).toBe("events");
    expect(effectiveListingTab("all", true)).toBe("all");
  });
  it("tabs pick their kinds", () => {
    const o = toOccasionItem({ tags: ["Lunch"] });
    expect(tabIncludes("all", o) && tabIncludes("occasions", o)).toBe(true);
    expect(tabIncludes("events", o)).toBe(false);
    expect(tabIncludes("occasions", { id: 1 })).toBe(false);
  });
  it("shows only active occasions within Show Until", () => {
    const rows = [
      { id: 1, is_active: true, show_until: "2026-12-09" },
      { id: 2, is_active: true, show_until: "2026-12-08" },
      { id: 3, is_active: false, show_until: null },
    ];
    expect(visibleOccasions(rows, "2026-12-09").map((r) => r.id)).toEqual([1]);
  });
  it("says Book by before the deadline and Bookings closed after", () => {
    const o = { booking_deadline: "2026-12-15", start_date: "2026-12-25" };
    expect(occasionDeadlineLine(o, "2026-12-15")).toBe("Book by 15 Dec");
    expect(occasionDeadlineLine(o, "2026-12-16")).toBe("Bookings closed");
    expect(occasionDeadlineLine({}, "2026-12-01")).toBeNull();
  });
  it("says Multiple times for several slots", () => {
    expect(occasionTimeLine({ time_slots: ["12:00", "15:00"] }, (t) => t)).toBe("Multiple times");
    expect(occasionTimeLine({ start_time: "12:00" }, () => "12:00 PM")).toBe("12:00 PM");
  });
  it("counts as booking required with a booking link or the flag", () => {
    expect(toOccasionItem({ booking_links: ["x"] }).booking_link).toBeTruthy();
    expect(toOccasionItem({}).booking_link).toBe("");
  });
});
