// Special (festive) opening hours for one-off dates.
// Stored and exchanged as "24 Dec 2026: 08:00 - 13:00|25 Dec 2026: Closed".
// On a listed date these hours replace the normal weekday hours everywhere.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export type SpecialHoursEntry = { date: string; hours: string }; // date = YYYY-MM-DD

const pad = (n: number) => String(n).padStart(2, "0");

/** "24 Dec 2026" (also forgiving: "24 December 2026", "2026-12-24") → "2026-12-24" */
export function parseSpecialDate(raw: string): string | null {
  const t = raw.trim();
  const iso = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (iso) return `${iso[1]}-${pad(+iso[2])}-${pad(+iso[3])}`;
  const m = t.match(/^(\d{1,2})\s+([A-Za-z]{3,})\.?\s+(\d{4})$/);
  if (!m) return null;
  const mi = MONTHS.findIndex((x) => x.toLowerCase() === m[2].slice(0, 3).toLowerCase());
  const d = +m[1];
  if (mi < 0 || d < 1 || d > 31) return null;
  return `${m[3]}-${pad(mi + 1)}-${pad(d)}`;
}

export function formatSpecialDate(iso: string): string {
  const [y, mo, d] = iso.split("-").map(Number);
  return `${pad(d)} ${MONTHS[mo - 1]} ${y}`;
}

/** Read the stored/CSV text. Unreadable parts are reported, not kept. */
export function parseSpecialHours(raw: unknown): { entries: SpecialHoursEntry[]; invalid: string[] } {
  const entries: SpecialHoursEntry[] = [];
  const invalid: string[] = [];
  if (typeof raw !== "string" || !raw.trim()) return { entries, invalid };
  for (const part of raw.split("|")) {
    const p = part.trim();
    if (!p) continue;
    const idx = p.indexOf(":");
    const date = idx > 0 ? parseSpecialDate(p.slice(0, idx)) : null;
    const hours = idx > 0 ? p.slice(idx + 1).trim() : "";
    if (!date || !hours) { invalid.push(p); continue; }
    entries.push({ date, hours });
  }
  entries.sort((a, b) => a.date.localeCompare(b.date));
  return { entries, invalid };
}

export const serializeSpecialHours = (entries: SpecialHoursEntry[]): string =>
  entries
    .filter((e) => e.date && e.hours.trim())
    .sort((a, b) => a.date.localeCompare(b.date))
    .map((e) => `${formatSpecialDate(e.date)}: ${e.hours.trim()}`)
    .join("|");

/** Today's calendar date in Hoedspruit (Johannesburg), YYYY-MM-DD. */
export const johannesburgDate = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** The special hours that apply today, or null on a normal day. */
export function specialHoursToday(raw: unknown, now: Date = new Date()): string | null {
  const today = johannesburgDate(now);
  return parseSpecialHours(raw).entries.find((e) => e.date === today)?.hours ?? null;
}

/** Entries from today onwards, for the listing page's Special Hours card. */
export function upcomingSpecialHours(raw: unknown, now: Date = new Date()): SpecialHoursEntry[] {
  const today = johannesburgDate(now);
  return parseSpecialHours(raw).entries.filter((e) => e.date >= today);
}

// ----- Several sets (e.g. Kitchen and Bar) -----
// Labels: "Kitchen|Bar". Hours: sets separated by "||".
export type SpecialHoursSet = { label: string; entries: SpecialHoursEntry[] };

export const splitSpecialSets = (raw: unknown): string[] =>
  typeof raw === "string" && raw.trim() ? raw.split("||").map((s) => s.trim()) : [];

export function parseSpecialHoursSets(labelRaw: unknown, hoursRaw: unknown): SpecialHoursSet[] {
  const labels = typeof labelRaw === "string" ? labelRaw.split("|").map((s) => s.trim()) : [];
  return splitSpecialSets(hoursRaw).map((cell, i) => ({
    label: labels[i] && labels[i] !== "-" ? labels[i] : "",
    entries: parseSpecialHours(cell).entries,
  }));
}

export const serializeSpecialHoursSets = (sets: SpecialHoursSet[]) => {
  const kept = sets.filter((s) => s.entries.some((e) => e.date && e.hours.trim()));
  return {
    hours: kept.map((s) => serializeSpecialHours(s.entries)).join("||"),
    labels: kept.some((s) => s.label.trim()) ? kept.map((s) => s.label.trim() || "-").join("|") : "",
  };
};

/** Today's special hours per set (null where that set has nothing today). */
export function specialHoursTodaySets(hoursRaw: unknown, now: Date = new Date()): (string | null)[] {
  return splitSpecialSets(hoursRaw).map((cell) => specialHoursToday(cell, now));
}

/**
 * The sets worth showing on a listing page: only the dates still to come, and a
 * set whose last date has already passed drops out entirely so its card never
 * outlives the final special date.
 */
export function upcomingSpecialHoursSets(
  labelRaw: unknown,
  hoursRaw: unknown,
  now: Date = new Date(),
): SpecialHoursSet[] {
  const today = johannesburgDate(now);
  return parseSpecialHoursSets(labelRaw, hoursRaw)
    .map((set) => ({ label: set.label, entries: set.entries.filter((e) => e.date >= today) }))
    .filter((set) => set.entries.length > 0);
}

/**
 * Whether any set covers the given Johannesburg date. When it does, the special
 * hours card leads the tab instead of sitting under the everyday one.
 */
export function specialHoursCover(sets: { entries: SpecialHoursEntry[] }[], dateIso: string): boolean {
  return sets.some((set) => set.entries.some((e) => e.date === dateIso));
}
