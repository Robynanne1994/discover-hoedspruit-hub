// The one place a stored time becomes display text. Every time the app shows
// is 24-hour HH:MM with a leading zero and no AM or PM; ranges join with a
// spaced hyphen. Words ("Late", "Closed") and anything unreadable are data,
// so they come back exactly as typed, never blanked or guessed.

const ONE = /^(\d{1,2})[:.]?(\d{2})?(?::\d{2})?$/;

/** "7:30", "07.30", "0730", "19:00:00", "9" as "07:30", "19:00", "09:00"; null when it is not a time. */
export function parseClock(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const m = String(raw).trim().match(ONE);
  if (!m) return null;
  const h = parseInt(m[1], 10);
  const min = m[2] ? parseInt(m[2], 10) : 0;
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

/** A time as HH:MM; text that is not a time is returned as typed, blank stays blank. */
export function formatClock(raw: string | null | undefined): string {
  if (raw == null) return "";
  return parseClock(raw) ?? String(raw).trim();
}

/** "09:00 - 16:00"; a missing or repeated end leaves the start alone. */
export function formatClockRange(start: string | null | undefined, end?: string | null): string {
  const a = formatClock(start);
  const b = formatClock(end);
  if (!a) return b;
  return b && b !== a ? `${a} - ${b}` : a;
}

/**
 * A whole hours cell ("8:00–17:00", "08:00 - 13:00, 14:00 - 17:00"): every
 * H:MM inside gains its zero and dashes become spaced hyphens. Words stay.
 */
export function formatHoursText(raw: string | null | undefined): string {
  if (!raw) return "";
  return String(raw)
    .trim()
    .replace(/(?<![\d:.])(\d{1,2})[:.](\d{2})(?![\d:])/g, (whole, h: string, m: string) =>
      Number(h) > 23 || Number(m) > 59 ? whole : `${h.padStart(2, "0")}:${m}`)
    .replace(/\s*[-–]\s*/g, " - ");
}
