import { describe, expect, it } from "vitest";
import { activeSavedDeals, emptySavesHeading, emptySavesLine, eventDateBlock, firstName, followerLabel, savedLine, savesHeading, upcomingSavedEvents } from "./publicProfile";

describe("public profile wording", () => {
  it("says follower for one and followers otherwise", () => {
    expect(followerLabel(1)).toBe("follower");
    expect(followerLabel(0)).toBe("followers");
    expect(followerLabel(2)).toBe("followers");
  });

  it("uses the viewed person's first name in the heading", () => {
    expect(firstName("robyn anne dawes")).toBe("Robyn");
    expect(savesHeading(firstName("Robyn Anne"))).toBe("Robyn's Saves");
    expect(savesHeading(firstName("  "))).toBe("Saves");
  });

  it("counts saved items per tab, singular for one", () => {
    expect(savedLine(5, "listings")).toBe("5 Saved Listings");
    expect(savedLine(1, "deals")).toBe("1 Saved Deal");
    expect(savedLine(0, "resources")).toBe("0 Saved Resources");
  });

  it("names the selected tab in the empty heading and description", () => {
    expect(emptySavesHeading("listings")).toBe("No Listings saved yet");
    expect(emptySavesHeading("deals")).toBe("No Deals saved yet");
    expect(emptySavesHeading("events")).toBe("No Events saved yet");
    expect(emptySavesHeading("resources")).toBe("No Resources saved yet");
    expect(emptySavesLine("Robyn", "listings")).toBe("When Robyn saves a listing, it will show up here.");
    expect(emptySavesLine("Robyn", "events")).toBe("When Robyn saves an event, it will show up here.");
    expect(emptySavesLine(null, "deals")).toBe("When they save a deal, it will show up here.");
  });

  it("builds the event date block from a calendar date", () => {
    expect(eventDateBlock("2026-12-19")).toEqual({ day: "Sat", date: "19", month: "Dec" });
    expect(eventDateBlock("2026-12-19T22:30:00+02:00")?.date).toBe("19");
    expect(eventDateBlock("Every Saturday")).toBeNull();
    expect(eventDateBlock(null)).toBeNull();
  });
});

describe("public profile current saves", () => {
  const now = new Date("2026-12-16T12:00:00Z");

  it("keeps only upcoming, happening and undated events", () => {
    const events = [
      { id: "past", start_date: "2026-12-15", start_time: "10:00", end_time: "12:00" },
      { id: "happening", start_date: "2026-12-16", start_time: "10:00", end_time: "16:00" },
      { id: "future", start_date: "2026-12-20", start_time: "10:00" },
      { id: "undated", recurrence: "weekly:6" },
    ];

    expect(upcomingSavedEvents(events, now).map((event) => event.id)).toEqual(["happening", "future", "undated"]);
  });

  it("keeps a multi-day event until its final session finishes", () => {
    const events = [{ id: "running", start_date: "2026-12-15", end_date: "2026-12-16", start_time: "10:00", end_time: "16:00" }];
    expect(upcomingSavedEvents(events, now)).toHaveLength(1);
    expect(upcomingSavedEvents(events, new Date("2026-12-16T14:00:00Z"))).toHaveLength(0);
  });

  it("keeps active deals through their last valid day and excludes expired or done deals", () => {
    const deals = [
      { id: "ongoing", is_active: true, valid_until: null },
      { id: "last-day", is_active: true, valid_until: "2026-12-16" },
      { id: "expired", is_active: true, valid_until: "2026-12-15" },
      { id: "done", is_active: true, is_done: true, valid_until: null },
      { id: "inactive", is_active: false, valid_until: null },
    ];

    expect(activeSavedDeals(deals, "2026-12-16").map((deal) => deal.id)).toEqual(["ongoing", "last-day"]);
  });
});
