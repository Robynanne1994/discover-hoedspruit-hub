import { describe, expect, it } from "vitest";
import { distanceKm, hoursRow, locationRow, ratingRow, usualHoursLine } from "./listingInfoCard";

describe("info card hours row", () => {
  it("reads Open Now with the closing time and opens the Hours tab", () => {
    expect(hoursRow({ status: { state: "open", closes: "21:00", minutesLeft: 300 } })).toMatchObject({
      tone: "open", title: "Open Now", subtitle: "Closes at 21:00", action: "Hours", target: { kind: "tab", tab: "hours" },
    });
  });
  it("reads Closes Soon within the last hour only", () => {
    expect(hoursRow({ status: { state: "open", closes: "21:00", minutesLeft: 60 } })).toMatchObject({ tone: "soon", title: "Closes Soon" });
    expect(hoursRow({ status: { state: "open", closes: "21:00", minutesLeft: 61 } })).toMatchObject({ tone: "open", title: "Open Now" });
    expect(hoursRow({ status: { state: "open", closes: "21:00", minutesLeft: 61 } })?.title).toBe("Open Now");
  });
  it("reads Closed Now with the next opening, naming the day when it is not today", () => {
    expect(hoursRow({ status: { state: "closed", opensAt: "08:00", opensDay: "Tomorrow" } })).toMatchObject({
      tone: "closed", title: "Closed Now", subtitle: "Opens at 08:00 tomorrow",
    });
    expect(hoursRow({ status: { state: "closed", opensAt: "08:00", opensDay: "Today", minutesLeft: 200 } })?.subtitle).toBe("Opens at 08:00");
  });
  it("reads Opens Soon in the hour before opening", () => {
    expect(hoursRow({ status: { state: "closed", opensAt: "08:00", opensDay: "Today", minutesLeft: 45 } })?.title).toBe("Opens Soon");
  });
  it("covers always open, by appointment and temporarily closed", () => {
    expect(hoursRow({ status: { state: "open", alwaysOpen: true } })).toMatchObject({ title: "Open Now", subtitle: "Never Closes" });
    expect(hoursRow({ status: { state: "appointment" } })).toMatchObject({ tone: "muted", title: "By Appointment" });
    expect(hoursRow({ status: { state: "temporarily_closed" }, holidayName: "Christmas Day" })).toMatchObject({ tone: "closed", title: "Temporarily Closed" });
  });
  it("names the set of hours when there is more than one", () => {
    expect(hoursRow({ status: { state: "open", closes: "21:00" }, scheduleLabel: "Restaurant" })?.subtitle).toBe("Restaurant · Closes at 21:00");
  });
  it("is hidden when the listing has no hours", () => {
    expect(hoursRow({ status: null, holidayName: "Christmas Day" })).toBeNull();
  });
});

describe("info card public holiday", () => {
  const open = { state: "open" as const, closes: "21:00" };
  it("warns that hours might differ and asks on WhatsApp", () => {
    expect(hoursRow({ status: open, holidayName: "Day of Reconciliation", usualToday: "08:00 - 21:00", whatsappHref: "https://wa.me/27820000000", callHref: "tel:0820000000" })).toEqual({
      key: "hours", tone: "holiday", title: "Hours Might Differ Today",
      subtitle: "Day of Reconciliation · Usually Open Till 21:00",
      action: "Ask", target: { kind: "link", href: "https://wa.me/27820000000", external: true },
    });
  });
  it("falls back to Call, then to the Hours tab", () => {
    expect(hoursRow({ status: open, holidayName: "X", callHref: "tel:0820000000" })?.target).toEqual({ kind: "link", href: "tel:0820000000", external: false });
    expect(hoursRow({ status: open, holidayName: "X" })).toMatchObject({ action: "Hours", target: { kind: "tab", tab: "hours" } });
  });
  it("says Usually Closed on a weekday that is normally closed", () => {
    expect(hoursRow({ status: { state: "closed" }, holidayName: "Christmas Day", usualToday: "Closed" })?.subtitle).toBe("Christmas Day · Usually Closed");
    expect(usualHoursLine("")).toBe("Usually Closed");
    expect(usualHoursLine("Always Open")).toBe("Usually Open All Day");
    expect(usualHoursLine("7 - 16.30")).toBe("Usually Open Till 16:30");
  });
  it("shows the normal row when the business confirmed its holiday hours", () => {
    expect(hoursRow({ status: { state: "open", closes: "14:00", minutesLeft: 180 }, holidayName: "Christmas Day", holidayHoursConfirmed: true, whatsappHref: "https://wa.me/1" })).toMatchObject({
      tone: "open", title: "Open Now", subtitle: "Closes at 14:00", action: "Hours",
    });
  });
});

describe("info card rating row", () => {
  it("is hidden without a rating", () => {
    expect(ratingRow({ rating: null, reviewsCount: 12 })).toBeNull();
  });
  it("shows the rating and a thousands comma in the count", () => {
    expect(ratingRow({ rating: 4.3, reviewsCount: 1082, reviewsUrl: "https://g.co/x" })).toEqual({
      key: "rating", title: "4.3 Rating", subtitle: "From 1,082 Google Reviews",
      action: "Reviews", target: { kind: "link", href: "https://g.co/x", external: true },
    });
  });
  it("has no action without a reviews link, and a plain subtitle without a count", () => {
    expect(ratingRow({ rating: "5" })).toMatchObject({ title: "5 Rating", subtitle: "Google Reviews", action: undefined, target: null });
  });
});

describe("info card location row", () => {
  it("shows the distance with the address and opens the Location tab", () => {
    expect(locationRow({ kmFromTown: "1,2km", address: "R527, Hoedspruit", hasLocationTab: true })).toEqual({
      key: "location", title: "1.2 km from town", subtitle: "R527, Hoedspruit", action: "Map", target: { kind: "tab", tab: "location" },
    });
  });
  it("falls back to Location, and hides with nothing to show", () => {
    expect(locationRow({ kmFromTown: null, address: "Kamogelo Centre", hasLocationTab: true })?.title).toBe("Location");
    expect(locationRow({ kmFromTown: "", address: " ", hasLocationTab: false })).toBeNull();
    expect(distanceKm("26 km")).toBe("26");
  });
});
