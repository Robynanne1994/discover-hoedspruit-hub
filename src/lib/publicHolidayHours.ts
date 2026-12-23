// A listing's general hours on any South African public holiday
// (listings.public_holiday_hours). Separate from special_open_hours, which is
// for one-off dates and always wins on a date it covers.
//
// One value per set of hours, joined with "||" in schedule order (opening_hours
// first, then additional_hours): "10:00 - 15:00||Closed". A single value applies
// to every set. A value is "Closed", "Normal Hours", "Always Open",
// "By Appointment" or times such as "08:00 - 12:00, 14:00 - 17:00".
import { isSAPublicHoliday } from "./southAfricaHolidays";
import { splitSpecialSets, specialHoursOn } from "./specialHours";

export const NORMAL_HOURS = "Normal Hours";
export const HOLIDAY_KEYWORDS = ["Closed", NORMAL_HOURS, "Always Open", "By Appointment"] as const;

const clock = (raw: string): string | null => {
  const m = raw.trim().match(/^(\d{1,2})(?:[:.h](\d{2}))?$/i);
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2] ?? "0");
  return h > 23 || min > 59 ? null : `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
};

/** One schedule's value in the stored form; "" for blank, null when it cannot be read. */
export function normalizeHolidayValue(raw: unknown): string | null {
  if (raw == null) return "";
  if (typeof raw !== "string") return null;
  const text = raw.trim().replace(/\s+/g, " ");
  if (!text || /^[-–—]+$/.test(text)) return "";
  const key = text.toLowerCase();
  if (key === "closed") return "Closed";
  if (/^normal( hours)?$/.test(key)) return NORMAL_HOURS;
  if (/^(always open|open 24 hours|24 hours|24\/7)$/.test(key)) return "Always Open";
  if (/^by appointment( only)?$/.test(key)) return "By Appointment";
  const sessions: string[] = [];
  for (const part of text.split(/[,;]/)) {
    const m = part.trim().match(/^(\S+?)\s*(?:-|–|—|\bto\b)\s*(\S+)$/i);
    const open = m ? clock(m[1]) : null, close = m ? clock(m[2]) : null;
    if (!open || !close) return null;
    sessions.push(`${open} - ${close}`);
  }
  return sessions.join(", ");
}

/** Per-schedule values in the stored form. Unreadable parts are reported and read as blank. */
export function parsePublicHolidayHours(raw: unknown): { values: string[]; invalid: string[] } {
  const values: string[] = [], invalid: string[] = [];
  if (typeof raw !== "string" || !raw.trim()) return { values, invalid };
  for (const part of raw.split("||")) {
    const value = normalizeHolidayValue(part);
    if (value == null) invalid.push(part.trim());
    values.push(value ?? "");
  }
  return { values, invalid };
}

export const hasPublicHolidayHours = (raw: unknown): boolean =>
  typeof raw === "string" && raw.trim() !== "" && parsePublicHolidayHours(raw).values.some(Boolean);

/** The value for schedule N ("" when not set). One stored value applies to every schedule. */
export function publicHolidayValueFor(raw: unknown, scheduleIndex: number): string {
  const { values } = parsePublicHolidayHours(raw);
  return (values.length === 1 ? values[0] : values[scheduleIndex]) ?? "";
}

/** One value per schedule, for an editor showing `count` sets of hours. */
export const publicHolidayFormValues = (raw: unknown, count: number): string[] =>
  Array.from({ length: Math.max(1, count) }, (_, i) => publicHolidayValueFor(raw, i));

/** Stored text for per-schedule values; "" when nothing is set. */
export function serializePublicHolidayHours(values: string[]): string {
  const clean = values.map((v) => normalizeHolidayValue(v) ?? "");
  if (!clean.some(Boolean)) return "";
  if (clean.every((v) => v === clean[0])) return clean[0];
  return clean.join("||");
}

/**
 * Stored text for an editor's values, lined up with the sets of hours that are
 * actually saved: an extra set with no hours is dropped on save, and its value
 * goes with it so the rest never shift onto the wrong set.
 */
export function serializePublicHolidayForSets(values: string[], extraSets: { hours?: Record<string, string> }[]): string {
  const kept = extraSets
    .map((set, i) => ({ set, i }))
    .filter(({ set }) => Object.values(set.hours ?? {}).some((v) => typeof v === "string" && v.trim() !== ""));
  return serializePublicHolidayHours([values[0] ?? "", ...kept.map(({ i }) => values[i + 1] ?? "")]);
}

/** Values after one extra set of hours is removed from an editor. */
export const removeHolidayValueAt = (values: string[], extraIndex: number): string[] =>
  values.filter((_, i) => i !== extraIndex + 1);

/** Name of the SA public holiday on a YYYY-MM-DD (Johannesburg) date, or null. */
export function publicHolidayNameOn(dateIso: string): string | null {
  const [y, m, d] = dateIso.split("-").map(Number);
  if (!y || !m || !d) return null;
  const hit = isSAPublicHoliday(new Date(y, m - 1, d));
  return hit.isHoliday ? hit.name ?? "Public Holiday" : null;
}

type HolidaySource = { public_holiday_hours?: unknown; special_open_hours?: unknown };

/**
 * The confirmed hours for one schedule on a public holiday, or null when the
 * date is not a holiday or this schedule has no holiday hours (so the caller
 * keeps what it shows today). Special hours covering the date win; "Normal
 * Hours" reads as that weekday's ordinary hours.
 */
export function holidayDayHours(
  listing: HolidaySource,
  scheduleIndex: number,
  dateIso: string,
  ordinary: string | null | undefined,
  /** Which set of special hours belongs to this schedule, when it differs from the holiday value's position. */
  specialIndex: number = scheduleIndex,
): string | null {
  const value = publicHolidayValueFor(listing.public_holiday_hours, scheduleIndex);
  if (!value || !publicHolidayNameOn(dateIso)) return null;
  const cells = splitSpecialSets(listing.special_open_hours);
  const cell = cells.length === 1 ? cells[0] : cells[specialIndex];
  const special = cell ? specialHoursOn(cell, dateIso) : null;
  if (special) return special;
  return value === NORMAL_HOURS ? (ordinary ?? "").trim() : value;
}

export const PUBLIC_HOLIDAY_HOURS_EXAMPLE = "Closed, Normal Hours, Always Open, By Appointment or 08:00 - 13:00, with || between two sets of hours";

/** A CSV cell: blank keeps the stored value on an update, "-" clears, unreadable is an error. */
export function publicHolidayCsvCell(cell: string | undefined, isUpdate: boolean):
  { skip: true } | { skip: false; value: string | null } | { error: string } {
  const text = (cell ?? "").trim();
  if (text === "") return isUpdate ? { skip: true } : { skip: false, value: null };
  if (/^[-–—]+$/.test(text)) return { skip: false, value: null };
  const { values, invalid } = parsePublicHolidayHours(text);
  if (invalid.length) return { error: `public_holiday_hours "${invalid[0].slice(0, 40)}" could not be read — use ${PUBLIC_HOLIDAY_HOURS_EXAMPLE}. Left unchanged` };
  return { skip: false, value: serializePublicHolidayHours(values) || null };
}

/** Same rule the portal save function checks. */
export const isValidPublicHolidayHours = (v: unknown): boolean =>
  v == null || v === "" || (typeof v === "string" && v.length <= 500 && parsePublicHolidayHours(v).invalid.length === 0
    && v === v.split("||").map((p) => normalizeHolidayValue(p)).join("||"));
