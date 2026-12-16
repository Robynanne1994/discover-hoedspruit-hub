import { describe, expect, it } from "vitest";
import { emptySavesLine, eventDateBlock, firstName, followerLabel, savedLine, savesHeading } from "./publicProfile";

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
    expect(savedLine(5, "listings")).toBe("5 saved listings");
    expect(savedLine(1, "deals")).toBe("1 saved deal");
    expect(savedLine(0, "resources")).toBe("0 saved resources");
  });

  it("swaps the item word in the empty state", () => {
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
