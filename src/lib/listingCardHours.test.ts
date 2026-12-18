import { describe, expect, it } from "vitest";
import { CLOSING_SOON_INK, closingTone, formatCardClock, listingCardHours, listingMatchesHours } from "./listingCardHours";

const weekdays = { monday: "07:30 - 17:00", tuesday: "07:30 - 17:00", wednesday: "07:30 - 17:00", thursday: "07:30 - 17:00", friday: "07:30 - 17:00", saturday: "Closed", sunday: "Closed" };
describe("category card hours", () => {
  const mixed = { opening_hours: { ...weekdays, saturday: "By Appointment" } };
  const saturday = new Date("2026-11-07T10:00:00");
  it("excludes By Appointment from Open Now", () => {
    expect(listingMatchesHours(mixed, "open", saturday)).toBe(false);
  });
  it("excludes By Appointment from Closed Now but includes it under All", () => {
    expect(listingMatchesHours(mixed, "closed", saturday)).toBe(false);
    expect(listingMatchesHours(mixed, "all", saturday)).toBe(true);
  });
  it("preserves normal open and closed days on a mixed listing", () => {
    const listing = { opening_hours: { ...weekdays, monday: "08:00 - 17:00", saturday: "By Appointment" } };
    expect(listingCardHours(listing, new Date("2026-11-09T10:00:00"))).toEqual({ state: "open", label: "Open", detail: "Closes 5PM", minutesLeft: 420 });
    expect(listingMatchesHours(listing, "closed", new Date("2026-11-08T10:00:00"))).toBe(true);
    expect(listingMatchesHours(listing, "open", new Date("2026-11-09T18:00:00"))).toBe(false);
  });
  it("labels the card By Appointment without a next-change time", () => {
    expect(listingCardHours(mixed, saturday)).toEqual({ state: "appointment", label: "By Appointment" });
  });
  it("recognises case-insensitive appointment hours in an additional schedule", () => {
    expect(listingCardHours({ additional_hours: [{ label: "Office", hours: { saturday: "by APPOINTMENT" } }] }, saturday)).toEqual({ state: "appointment", label: "By Appointment" });
  });
  it("keeps the first populated appointment schedule when another is open", () => {
    const listing = { ...mixed, additional_hours: [{ label: "Bar", hours: { saturday: "Always Open" } }] };
    expect(listingMatchesHours(listing, "open", saturday)).toBe(false);
    expect(listingMatchesHours(listing, "closed", saturday)).toBe(false);
  });
  it("uses By Appointment from a special-date override", () => {
    const listing = { opening_hours: weekdays, special_open_hours: "09 Nov 2026: By Appointment" };
    const now = new Date("2026-11-09T10:00:00");
    expect(listingCardHours(listing, now)).toEqual({ state: "appointment", label: "By Appointment" });
    expect(listingMatchesHours(listing, "open", now)).toBe(false);
    expect(listingMatchesHours(listing, "closed", now)).toBe(false);
  });
  it("filters Open Now and Closed Now by the first populated schedule", () => {
    const listing = { opening_hours: weekdays, additional_hours: [{ label: "Bar", hours: { saturday: "Always Open" } }] };
    const saturday = new Date("2026-11-07T10:00:00");
    expect(listingMatchesHours(listing, "open", saturday)).toBe(false);
    expect(listingMatchesHours(listing, "closed", saturday)).toBe(true);
    expect(listingMatchesHours(listing, "all", saturday)).toBe(true);
    expect(listingMatchesHours(listing, "open", new Date("2026-11-09T10:00:00"))).toBe(true);
  });
  it("includes unknown hours only under All", () => {
    expect(listingMatchesHours({}, "all")).toBe(true);
    expect(listingMatchesHours({}, "open")).toBe(false);
    expect(listingMatchesHours({}, "closed")).toBe(false);
  });
  it("uses the first populated schedule even when only the second is open", () => {
    const result = listingCardHours({ opening_hours_label: "General", opening_hours: weekdays, additional_hours: [{ label: "Bar", hours: { saturday: "Always Open" } }] }, new Date("2026-11-07T10:00:00"));
    expect(result).toEqual({ state: "closed", label: "Closed", detail: "Opens 7:30AM Mon" });
  });
  it("uses the first populated additional set if the primary is empty", () => {
    expect(listingCardHours({ opening_hours: {}, additional_hours: [{ label: "Empty", hours: {} }, { label: "Kitchen", hours: weekdays }] }, new Date("2026-11-09T10:00:00"))).toEqual({ state: "open", label: "Open", detail: "Closes 5PM", minutesLeft: 420 });
  });
  it("skips Saturday and Sunday and abbreviates Monday", () => {
    expect(listingCardHours({ opening_hours: weekdays }, new Date("2026-11-07T10:00:00")).detail).toBe("Opens 7:30AM Mon");
  });
  it("includes today's opening without a weekday when not yet open", () => {
    expect(listingCardHours({ opening_hours: weekdays }, new Date("2026-11-09T06:00:00"))).toEqual({ state: "closed", label: "Closed", detail: "Opens 7:30AM" });
  });
  it("advances to the next day after closing rather than quoting today's past opening", () => {
    expect(listingCardHours({ opening_hours: weekdays }, new Date("2026-11-09T18:00:00")).detail).toBe("Opens 7:30AM");
  });
  it("omits tomorrow's weekday but keeps Monday when Sunday is closed", () => {
    const hours = { monday: "08:00 - 17:00", saturday: "Closed", sunday: "Closed" };
    expect(listingCardHours({ opening_hours: hours }, new Date("2026-11-08T10:00:00")).detail).toBe("Opens 8AM");
    expect(listingCardHours({ opening_hours: hours }, new Date("2026-11-07T10:00:00")).detail).toBe("Opens 8AM Mon");
  });
  it("identifies always-open cards", () => {
    expect(listingCardHours({ opening_hours: { monday: "Always Open" } }, new Date("2026-11-09T10:00:00"))).toEqual({ state: "open", label: "Open", detail: "Always Open" });
  });
  it("reads the previous day's overnight closing time", () => {
    expect(listingCardHours({ opening_hours: { monday: "18:00 - 02:00", tuesday: "Closed" } }, new Date("2026-11-10T01:00:00"))).toEqual({ state: "open", label: "Open", detail: "Closes 2AM", minutesLeft: 60 });
  });
  it("omits zero minutes but preserves populated minutes", () => {
    expect(formatCardClock("09:00")).toBe("9AM");
    expect(formatCardClock("09:30")).toBe("9:30AM");
    expect(formatCardClock("21:00")).toBe("9PM");
    expect(formatCardClock("00:00")).toBe("12AM");
    expect(formatCardClock("12:00")).toBe("12PM");
  });
  it("shortens a closed card's next whole-hour opening", () => {
    expect(listingCardHours({ opening_hours: { monday: "09:00 - 17:00", saturday: "Closed", sunday: "Closed" } }, new Date("2026-11-07T10:00:00")).detail).toBe("Opens 9AM Mon");
  });
});
describe("closing time colour while open", () => {
  const luminance = (hex: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (hi + 0.05) / (lo + 0.05);
  };
  it("is muted grey with more than 60 minutes left and amber from 60 minutes down", () => {
    expect(closingTone(61)).toBe("#5F5E52");
    expect(closingTone(60)).toBe("#9A5B00");
    expect(closingTone(0)).toBe("#9A5B00");
    expect(closingTone(undefined)).toBe("#5F5E52");
  });
  it("is never the closed red", () => {
    for (const m of [0, 30, 60, 61, 600]) expect(closingTone(m).toUpperCase()).not.toBe("#C0392B");
  });
  it("keeps the amber readable on the card footer and on white", () => {
    expect(contrast(CLOSING_SOON_INK, "#F5F0E8")).toBeGreaterThanOrEqual(4.5);
    expect(contrast(CLOSING_SOON_INK, "#FFFFFF")).toBeGreaterThanOrEqual(4.5);
  });
  it("reports the minutes until closing, overnight runs included", () => {
    const day = { opening_hours: { monday: "08:00 - 17:00" } };
    expect(listingCardHours(day, new Date("2026-11-09T16:00:00")).minutesLeft).toBe(60);
    expect(listingCardHours(day, new Date("2026-11-09T10:00:00")).minutesLeft).toBe(420);
    const bar = { opening_hours: { monday: "18:00 - 02:00" } };
    expect(listingCardHours(bar, new Date("2026-11-09T23:00:00")).minutesLeft).toBe(180);
    expect(listingCardHours(bar, new Date("2026-11-10T01:30:00")).minutesLeft).toBe(30);
    expect(listingCardHours(day, new Date("2026-11-09T18:00:00")).minutesLeft).toBeUndefined();
  });
});
