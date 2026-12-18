import { SOON_MINUTES } from "./listingInfoCard";
import { MUTED } from "./type";
import { DAY_KEYS, formatClock12, getHoursSchedules, isAlwaysOpen, isByAppointment, type HoursMap } from "./openHours";

type HoursSource = Parameters<typeof getHoursSchedules>[0];
export type ListingHoursFilter = "all" | "open" | "closed";
export function listingMatchesHours(listing: HoursSource, filter: ListingHoursFilter, now = new Date()): boolean {
  return filter === "all" || listingCardHours(listing, now).state === filter;
}
/** Dark amber for a closing time inside its last hour: 4.5:1 on white and on the card footer. */
export const CLOSING_SOON_INK = "#9A5B00";
/** A closing time is never red while the place is open: grey, then amber in the last hour. */
export const closingTone = (minutesLeft?: number | null): string =>
  minutesLeft != null && minutesLeft <= SOON_MINUTES ? CLOSING_SOON_INK : MUTED;
export const formatCardClock = (time: string): string =>
  formatClock12(time).replace(/:00(?=AM|PM)/, "");
const range = (value?: string) => {
  if (!value || /closed/i.test(value) || isByAppointment(value)) return null;
  const match = value.match(/(\d{1,2}(?:[:.]\d{2})?)\s*[-–]\s*(\d{1,2}(?:[:.]\d{2})?)/);
  if (!match) return null;
  const minutes = (time: string) => {
    const [h, m = "0"] = time.replace(".", ":").split(":");
    return Number(h) * 60 + Number(m);
  };
  return { start: match[1], end: match[2], opens: minutes(match[1]), closes: minutes(match[2]) };
};

function nextOpening(hours: HoursMap, now: Date, includeToday: boolean): string | undefined {
  const today = (now.getDay() + 6) % 7;
  const current = now.getHours() * 60 + now.getMinutes();
  for (let offset = includeToday ? 0 : 1; offset <= 7; offset++) {
    const key = DAY_KEYS[(today + offset) % 7];
    const value = hours[key];
    const opening = isAlwaysOpen(value) ? "00:00" : range(value)?.start;
    if (!opening) continue;
    if (offset === 0 && (range(value)?.opens ?? 0) <= current) continue;
    const day = offset <= 1 ? "" : ` ${key.slice(0, 3).replace(/^./, (c) => c.toUpperCase())}`;
    return `Opens ${formatCardClock(opening)}${day}`;
  }
}

/** Cards always speak for the first populated schedule, not whichever is open. */
export function listingCardHours(listing: HoursSource, now = new Date()): {
  state: "unknown" | "open" | "appointment" | "closed";
  label: string;
  detail?: string;
  /** Minutes until closing, only while open with a closing time. */
  minutesLeft?: number;
} {
  const schedule = getHoursSchedules(listing, now)[0];
  if (!schedule) return { state: "unknown", label: "Hours Unknown" };
  const hours = schedule.hours;
  const today = (now.getDay() + 6) % 7;
  const value = hours[DAY_KEYS[today]];
  if (isByAppointment(value)) return { state: "appointment", label: "By Appointment" };
  if (isAlwaysOpen(value)) return { state: "open", label: "Open", detail: "Always Open" };
  const current = now.getHours() * 60 + now.getMinutes();
  // An overnight opening belongs to yesterday, not to tonight's schedule.
  const previous = range(hours[DAY_KEYS[(today + 6) % 7]]);
  if (previous && previous.closes <= previous.opens && current <= previous.closes) {
    return { state: "open", label: "Open", detail: `Closes ${formatCardClock(previous.end)}`, minutesLeft: previous.closes - current };
  }
  const todayRange = range(value);
  if (todayRange) {
    const closing = todayRange.closes <= todayRange.opens ? todayRange.closes + 1440 : todayRange.closes;
    if (current >= todayRange.opens && current <= closing) {
      return { state: "open", label: "Open", detail: `Closes ${formatCardClock(todayRange.end)}`, minutesLeft: closing - current };
    }
  }
  return { state: "closed", label: "Closed", detail: nextOpening(hours, now, true) };
}