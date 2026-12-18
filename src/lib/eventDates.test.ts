import { describe, expect, it } from "vitest";
import { formatEventDateShort } from "./eventDates";
import { posterDateGuide } from "./imageSlotGuides";
import { POSTER_CARD_CHROME } from "./cardChrome";

describe("event date badges on photos", () => {
  it("reads day first for a one-day event", () => {
    expect(formatEventDateShort({ start_date: "2026-12-18" })).toBe("18 Dec");
  });

  it("reads day first for a range in one month", () => {
    expect(formatEventDateShort({ start_date: "2026-12-18", end_date: "2026-12-20" })).toBe("18 - 20 Dec");
  });

  it("reads day first on both ends of a range across months", () => {
    expect(formatEventDateShort({ start_date: "2026-12-30", end_date: "2027-01-02" })).toBe("30 Dec - 2 Jan");
  });

  it("puts the poster roundel top left at the Home pill's 8px inset", () => {
    expect(POSTER_CARD_CHROME.date).toMatchObject({ top: 8, left: 8 });
    expect(posterDateGuide()).toMatchObject({ anchor: "top-left", x: 8, y: 8 });
  });
});
