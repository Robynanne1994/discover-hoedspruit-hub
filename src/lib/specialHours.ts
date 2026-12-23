// Special (festive) opening hours for one-off dates.
// Stored and exchanged as "24 Dec 2026: 08:00 - 13:00|25 Dec 2026: Closed".
// On a listed date these hours replace the normal weekday hours everywhere.
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// date = YYYY-MM-DD; endDate (optional) makes the entry cover date..endDate inclusive.
export type SpecialHoursEntry = { date: string; hours: string; endDate?: string };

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

/** "21 - 23 Dec 2026", "28 Nov - 03 Dec 2026" or "28 Dec 2026 - 03 Jan 2027" → [start, end]. */
export function parseSpecialDateRange(raw: string): { date: string; endDate?: string } | null {
  const t = raw.trim();
  const single = parseSpecialDate(t);
  if (single) return { date: single };
  const m = t.match(/^(.+?)\s*[-–]\s*(.+)$/);
  if (!m) return null;
  const end = parseSpecialDate(m[2]);
  if (!end) return null;
  const [ey, em] = end.split("-");
  const left = m[1].trim();
  let start = parseSpecialDate(left);
  if (!start && /^\d{1,2}$/.test(left)) start = parseSpecialDate(`${left} ${MONTHS[+em - 1]} ${ey}`);
  if (!start && /^\d{1,2}\s+[A-Za-z]{3,}\.?$/.test(left)) start = parseSpecialDate(`${left} ${ey}`);
  if (!start || start > end) return null;
  return start === end ? { date: start } : { date: start, endDate: end };
}

export function formatSpecialDateRange(date: string, endDate?: string): string {
  if (!endDate || endDate === date) return formatSpecialDate(date);
  const [sy, sm, sd] = date.split("-").map(Number);
  const [ey, emo] = endDate.split("-").map(Number);
  if (sy === ey && sm === emo) return `${pad(sd)} - ${formatSpecialDate(endDate)}`;
  if (sy === ey) return `${pad(sd)} ${MONTHS[sm - 1]} - ${formatSpecialDate(endDate)}`;
  return `${formatSpecialDate(date)} - ${formatSpecialDate(endDate)}`;
}

/** Read the stored/CSV text, keeping ranges and the typed order. Unreadable parts are reported, not kept. */
export function parseSpecialHours(raw: unknown): { entries: SpecialHoursEntry[]; invalid: string[] } {
  const entries: SpecialHoursEntry[] = [];
  const invalid: string[] = [];
  if (typeof raw !== "string" || !raw.trim()) return { entries, invalid };
  for (const part of raw.split("|")) {
    const p = part.trim();
    if (!p) continue;
    const idx = p.indexOf(":");
    const range = idx > 0 ? parseSpecialDateRange(p.slice(0, idx)) : null;
    const hours = idx > 0 ? p.slice(idx + 1).trim() : "";
    if (!range || !hours) { invalid.push(p); continue; }
    entries.push({ ...range, hours });
  }
  return { entries, invalid };
}

const addDay = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
};

/** One entry per calendar day, date-ordered: what the listing page and open status use. */
export function expandSpecialHours(entries: SpecialHoursEntry[]): SpecialHoursEntry[] {
  const out: SpecialHoursEntry[] = [];
  for (const e of entries) {
    if (!e.date) continue;
    const end = e.endDate && e.endDate > e.date ? e.endDate : e.date;
    for (let d = e.date, n = 0; d <= end && n < 400; d = addDay(d), n++) out.push({ date: d, hours: e.hours });
  }
  return out.sort((a, b) => a.date.localeCompare(b.date));
}

/** Kept in the order given, so the editor's drag order is what the sheet shows. */
export const serializeSpecialHours = (entries: SpecialHoursEntry[]): string =>
  entries
    .filter((e) => e.date && e.hours.trim())
    .map((e) => `${formatSpecialDateRange(e.date, e.endDate)}: ${e.hours.trim()}`)
    .join("|");

/** Today's calendar date in Hoedspruit (Johannesburg), YYYY-MM-DD. */
export const johannesburgDate = (now: Date = new Date()): string =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** The special hours covering one YYYY-MM-DD date, or null when none do. */
export function specialHoursOn(raw: unknown, dateIso: string): string | null {
  return expandSpecialHours(parseSpecialHours(raw).entries).find((e) => e.date === dateIso)?.hours ?? null;
}

/** The special hours that apply today, or null on a normal day. */
export function specialHoursToday(raw: unknown, now: Date = new Date()): string | null {
  return specialHoursOn(raw, johannesburgDate(now));
}

/** Entries from today onwards, for the listing page's Special Hours card. */
export function upcomingSpecialHours(raw: unknown, now: Date = new Date()): SpecialHoursEntry[] {
  const today = johannesburgDate(now);
  return expandSpecialHours(parseSpecialHours(raw).entries).filter((e) => e.date >= today);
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
    .map((set) => ({ label: set.label, entries: expandSpecialHours(set.entries).filter((e) => e.date >= today) }))
    .filter((set) => set.entries.length > 0);
}

/**
 * Whether any set covers the given Johannesburg date. When it does, the special
 * hours card leads the tab instead of sitting under the everyday one.
 */
export function specialHoursCover(sets: { entries: SpecialHoursEntry[] }[], dateIso: string): boolean {
  return sets.some((set) => set.entries.some((e) => e.date === dateIso));
}

/**
 * The title of the set that covers the given Johannesburg date, or null when
 * none does. The everyday hours card uses it to name the special hours on the
 * day itself, instead of leaving its own hours standing there unexplained.
 */
export function specialHoursTitleCovering(
  sets: { title: string; entries: SpecialHoursEntry[] }[],
  dateIso: string,
): string | null {
  return sets.find((set) => set.entries.some((e) => e.date === dateIso))?.title ?? null;
}
