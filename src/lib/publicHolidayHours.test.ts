import { describe, it, expect } from "vitest";
import {
  holidayDayHours, isValidPublicHolidayHours, normalizeHolidayValue, parsePublicHolidayHours, publicHolidayCsvCell,
  publicHolidayFormValues, publicHolidayNameOn, publicHolidayValueFor, removeHolidayValueAt,
  serializePublicHolidayForSets, serializePublicHolidayHours,
} from "./publicHolidayHours";
import { getHoursSchedules, HOURS_COLUMNS, isMissingHoursColumn } from "./openHours";
import { listingCardHours, listingMatchesHours } from "./listingCardHours";
import { hoursRow } from "./listingInfoCard";

const week = {
  monday: "08:00 - 17:00", tuesday: "08:00 - 17:00", wednesday: "08:00 - 17:00", thursday: "08:00 - 17:00",
  friday: "08:00 - 17:00", saturday: "09:00 - 13:00", sunday: "Closed",
};
const shop = { opening_hours: week };
// Christmas Day 2026 is a Friday; Day of Goodwill is the Saturday after it.
const christmas = (time = "10:00") => new Date(`2026-12-25T${time}:00`);
const christmasEve = (time = "18:00") => new Date(`2026-12-24T${time}:00`);
const ordinaryTuesday = new Date("2026-11-03T10:00:00");

describe("value format", () => {
  it("cleans case, dashes and spacing into the stored form", () => {
    expect(normalizeHolidayValue("closed")).toBe("Closed");
    expect(normalizeHolidayValue(" NORMAL hours ")).toBe("Normal Hours");
    expect(normalizeHolidayValue("always open")).toBe("Always Open");
    expect(normalizeHolidayValue("By appointment")).toBe("By Appointment");
    expect(normalizeHolidayValue("8:00–13:00")).toBe("08:00 - 13:00");
    expect(normalizeHolidayValue("08.00 - 12.00 , 14:00 — 17:00")).toBe("08:00 - 12:00, 14:00 - 17:00");
    expect(normalizeHolidayValue("")).toBe("");
    expect(normalizeHolidayValue("mornings only")).toBeNull();
    expect(normalizeHolidayValue("25:00 - 26:00")).toBeNull();
  });
  it("reads one value per set, and one value for every set", () => {
    expect(parsePublicHolidayHours("10:00 - 15:00||closed")).toEqual({ values: ["10:00 - 15:00", "Closed"], invalid: [] });
    expect(publicHolidayValueFor("Closed", 0)).toBe("Closed");
    expect(publicHolidayValueFor("Closed", 2)).toBe("Closed");
    expect(publicHolidayValueFor("10:00 - 15:00||Closed", 1)).toBe("Closed");
    expect(publicHolidayValueFor("10:00 - 15:00||Closed", 2)).toBe("");
    expect(publicHolidayValueFor("Closed||", 1)).toBe("");
    expect(publicHolidayValueFor(null, 0)).toBe("");
    expect(publicHolidayFormValues("Closed", 2)).toEqual(["Closed", "Closed"]);
  });
  it("serialises without losing which set a value belongs to", () => {
    expect(serializePublicHolidayHours(["", ""])).toBe("");
    expect(serializePublicHolidayHours(["closed"])).toBe("Closed");
    expect(serializePublicHolidayHours(["Closed", "Closed"])).toBe("Closed");
    expect(serializePublicHolidayHours(["Closed", ""])).toBe("Closed||");
    expect(serializePublicHolidayHours(["", "8:00-13:00"])).toBe("||08:00 - 13:00");
  });
  it("drops the value of an extra set that will not be saved, and of a removed set", () => {
    const sets = [{ hours: { monday: "" } }, { hours: { monday: "16:00 - 00:00" } }];
    expect(serializePublicHolidayForSets(["Closed", "Always Open", "Normal Hours"], sets)).toBe("Closed||Normal Hours");
    expect(removeHolidayValueAt(["Closed", "Always Open", "Normal Hours"], 0)).toEqual(["Closed", "Normal Hours"]);
  });
  it("validates the stored form only", () => {
    expect(isValidPublicHolidayHours(null)).toBe(true);
    expect(isValidPublicHolidayHours("10:00 - 15:00||Closed")).toBe(true);
    expect(isValidPublicHolidayHours("closed")).toBe(false);
    expect(isValidPublicHolidayHours("whenever")).toBe(false);
  });
  it("uses the existing holiday dates", () => {
    expect(publicHolidayNameOn("2026-12-25")).toBe("Christmas Day");
    expect(publicHolidayNameOn("2026-11-03")).toBeNull();
  });
});

describe("CSV cell", () => {
  it("leaves the stored value alone when blank on an update, and is null on a new listing", () => {
    expect(publicHolidayCsvCell("", true)).toEqual({ skip: true });
    expect(publicHolidayCsvCell(undefined, true)).toEqual({ skip: true });
    expect(publicHolidayCsvCell("", false)).toEqual({ skip: false, value: null });
  });
  it('clears with "-"', () => {
    expect(publicHolidayCsvCell("-", true)).toEqual({ skip: false, value: null });
  });
  it("stores the clean format", () => {
    expect(publicHolidayCsvCell("8:00–13:00||CLOSED", true)).toEqual({ skip: false, value: "08:00 - 13:00||Closed" });
  });
  it("reports an unreadable value instead of saving it", () => {
    const out = publicHolidayCsvCell("half day", true);
    expect("error" in out && out.error).toMatch(/public_holiday_hours "half day" could not be read/);
  });
});

describe("which hours win", () => {
  it("leaves a blank listing exactly as it is on a holiday", () => {
    expect(getHoursSchedules({ ...shop, public_holiday_hours: null }, christmas())).toEqual(getHoursSchedules(shop, christmas()));
    expect(getHoursSchedules({ ...shop, public_holiday_hours: "  " }, christmas())).toEqual(getHoursSchedules(shop, christmas()));
    expect(listingCardHours({ ...shop, public_holiday_hours: null }, christmas())).toEqual({ state: "open", label: "Open", detail: "Closes 17:00", minutesLeft: 420 });
    expect(listingCardHours({ ...shop, public_holiday_hours: null }, christmasEve())).toEqual({ state: "closed", label: "Closed", detail: "Opens 08:00" });
  });
  it("Closed shuts the listing on the holiday", () => {
    const listing = { ...shop, public_holiday_hours: "Closed" };
    expect(getHoursSchedules(listing, christmas())[0].hours.friday).toBe("Closed");
    expect(listingCardHours(listing, christmas()).state).toBe("closed");
  });
  it("set hours replace the weekday hours", () => {
    const listing = { ...shop, public_holiday_hours: "08:00 - 13:00" };
    expect(listingCardHours(listing, christmas())).toMatchObject({ state: "open", detail: "Closes 13:00" });
    expect(listingCardHours(listing, christmas("14:00")).state).toBe("closed");
  });
  it("Normal Hours keeps the weekday hours", () => {
    const listing = { ...shop, public_holiday_hours: "Normal Hours" };
    expect(getHoursSchedules(listing, christmas())).toEqual(getHoursSchedules(shop, christmas()));
    expect(listingCardHours(listing, christmas())).toMatchObject({ state: "open", detail: "Closes 17:00" });
    expect(holidayDayHours(listing, 0, "2026-12-25", "08:00 - 17:00")).toBe("08:00 - 17:00");
  });
  it("gives each of two sets its own value, and leaves a set without one alone", () => {
    const two = { opening_hours: week, additional_hours: [{ label: "Bar", hours: { friday: "16:00 - 23:00" } }] };
    const s = getHoursSchedules({ ...two, public_holiday_hours: "10:00 - 15:00||Closed" }, christmas());
    expect(s.map((x) => x.hours.friday)).toEqual(["10:00 - 15:00", "Closed"]);
    const partial = getHoursSchedules({ ...two, public_holiday_hours: "Closed||" }, christmas());
    expect(partial.map((x) => x.hours.friday)).toEqual(["Closed", "16:00 - 23:00"]);
    const one = getHoursSchedules({ ...two, public_holiday_hours: "Closed" }, christmas());
    expect(one.map((x) => x.hours.friday)).toEqual(["Closed", "Closed"]);
  });
  it("follows the stored order when the listing has no main hours", () => {
    const barOnly = { opening_hours: {}, additional_hours: [{ label: "Bar", hours: { friday: "16:00 - 23:00" } }] };
    expect(getHoursSchedules({ ...barOnly, public_holiday_hours: "Closed||Always Open" }, christmas())[0].hours.friday).toBe("Always Open");
  });
  it("special hours beat public holiday hours, today and on an upcoming holiday", () => {
    const listing = { ...shop, public_holiday_hours: "Closed", special_open_hours: "25 Dec 2026: 09:00 - 11:00" };
    expect(getHoursSchedules(listing, christmas())[0].hours.friday).toBe("09:00 - 11:00");
    expect(getHoursSchedules(listing, christmasEve())[0].hours.friday).toBe("09:00 - 11:00");
    expect(listingCardHours(listing, christmasEve()).detail).toBe("Opens 09:00");
  });
  it("does not touch a day that is not a public holiday", () => {
    const listing = { ...shop, public_holiday_hours: "Closed" };
    expect(getHoursSchedules(listing, ordinaryTuesday)).toEqual(getHoursSchedules(shop, ordinaryTuesday));
    expect(listingCardHours(listing, ordinaryTuesday)).toEqual(listingCardHours(shop, ordinaryTuesday));
  });
  it("Open Now and Closed filters follow the holiday hours", () => {
    const closed = { ...shop, public_holiday_hours: "Closed" };
    expect(listingMatchesHours(shop, "open", christmas())).toBe(true);
    expect(listingMatchesHours(closed, "open", christmas())).toBe(false);
    expect(listingMatchesHours(closed, "closed", christmas())).toBe(true);
    expect(listingMatchesHours({ ...shop, public_holiday_hours: "Always Open" }, "open", christmas("22:00"))).toBe(true);
  });
  it("the next opening skips a closed holiday and uses holiday hours that differ", () => {
    // Friday and Saturday are both holidays, Sunday is closed anyway.
    expect(listingCardHours({ ...shop, public_holiday_hours: "Closed" }, christmasEve()).detail).toBe("Opens 08:00 Mon");
    expect(listingCardHours({ ...shop, public_holiday_hours: "10:00 - 14:00" }, christmasEve()).detail).toBe("Opens 10:00");
  });
  it("asks the database for the column and falls back when it is missing", () => {
    expect(HOURS_COLUMNS).toContain("public_holiday_hours");
    expect(isMissingHoursColumn({ message: "column listings.public_holiday_hours does not exist" })).toBe(true);
  });
});

describe("info card on a public holiday", () => {
  it("keeps Hours Might Differ Today when the listing has no holiday hours", () => {
    const row = hoursRow({ status: { state: "open", closes: "17:00", minutesLeft: 300 }, holidayName: "Christmas Day", usualToday: "08:00 - 17:00" });
    expect(row).toMatchObject({ title: "Hours Might Differ Today", subtitle: "Christmas Day · Usually Open Till 17:00" });
  });
  it("shows the real status with the holiday name leading the line under it", () => {
    const open = hoursRow({ status: { state: "open", closes: "13:00", minutesLeft: 180 }, holidayName: "Christmas Day", holidayHoursSet: true });
    expect(open).toMatchObject({ title: "Open Now", subtitle: "Christmas Day · Closes at 13:00", tone: "open" });
    const soon = hoursRow({ status: { state: "open", closes: "13:00", minutesLeft: 20 }, holidayName: "Christmas Day", holidayHoursSet: true });
    expect(soon?.title).toBe("Closes Soon");
    expect(hoursRow({ status: { state: "closed" }, holidayName: "Christmas Day", holidayHoursSet: true })).toMatchObject({ title: "Closed Now", subtitle: "Christmas Day" });
    expect(hoursRow({ status: { state: "appointment" }, holidayName: "Christmas Day", holidayHoursSet: true })).toMatchObject({ title: "By Appointment", subtitle: "Christmas Day" });
  });
  it("leaves special hours covering today exactly as they are", () => {
    const row = hoursRow({ status: { state: "open", closes: "11:00", minutesLeft: 90 }, holidayName: "Christmas Day", holidayHoursConfirmed: true, holidayHoursSet: true });
    expect(row).toMatchObject({ title: "Open Now", subtitle: "Closes at 11:00" });
  });
});
