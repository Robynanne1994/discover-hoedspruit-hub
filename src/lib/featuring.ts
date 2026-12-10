/**
 * Paid featuring (business portal step 4).
 *
 * Booked in whole Monday-to-Sunday weeks on Johannesburg dates, R250 a week,
 * earliest start next Monday. Each place holds 10 paid places a week, and up to
 * two of the admin's manual picks show on top without using one.
 */
export const PRICE_PER_WEEK_CENTS = 25000;
export const PAID_CAPACITY = 10;
export const MANUAL_CAP = 2;
export const MAX_WEEKS = 12;

export type FeaturePlacement = "home" | "category" | "events" | "specials";
export type FeatureItemType = "listing" | "event" | "special" | "occasion";
export type FeatureStatus = "pending" | "approved" | "rejected" | "withdrawn" | "expired";
export type FeatureWeek = { week_start: string; booked: number; free: number; after_end: boolean };

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const parse = (iso: string) => { const [y, m, d] = iso.split("-").map(Number); return new Date(Date.UTC(y, m - 1, d)); };
const fmt = (d: Date) => d.toISOString().slice(0, 10);
export const addDays = (iso: string, n: number) => { const d = parse(iso); d.setUTCDate(d.getUTCDate() + n); return fmt(d); };

/** Today's Johannesburg calendar date as YYYY-MM-DD. */
export const johannesburgToday = (now = new Date()) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg", year: "numeric", month: "2-digit", day: "2-digit" }).format(now);

/** The first bookable Monday: always next week's Monday, never the current week. */
export const nextMonday = (today: string) => {
  const dow = parse(today).getUTCDay() || 7; // 1 = Monday .. 7 = Sunday
  return addDays(today, 8 - dow);
};

export const weekEnd = (monday: string) => addDays(monday, 6);

/** "15 to 21 December 2026", "29 December 2026 to 4 January 2027". */
export const weekRangeLabel = (start: string, end = weekEnd(start)) => {
  const a = parse(start), b = parse(end);
  const day = (d: Date) => d.getUTCDate();
  const month = (d: Date) => MONTHS[d.getUTCMonth()];
  if (a.getUTCFullYear() !== b.getUTCFullYear()) return `${day(a)} ${month(a)} ${a.getUTCFullYear()} to ${day(b)} ${month(b)} ${b.getUTCFullYear()}`;
  if (a.getUTCMonth() !== b.getUTCMonth()) return `${day(a)} ${month(a)} to ${day(b)} ${month(b)} ${b.getUTCFullYear()}`;
  return `${day(a)} to ${day(b)} ${month(b)} ${b.getUTCFullYear()}`;
};

export const featurePrice = (weeks: number) => `R${(PRICE_PER_WEEK_CENTS * Math.max(0, weeks)) / 100}`;

/** A week can be booked when it has a free paid place and starts on or before the item ends. */
export const weekBookable = (w: FeatureWeek) => w.free > 0 && !w.after_end;

/** Can `count` weeks from `start` all be booked? */
export const runBookable = (weeks: FeatureWeek[], start: string, count: number) => {
  const byStart = new Map(weeks.map((w) => [w.week_start, w]));
  for (let i = 0; i < count; i++) {
    const w = byStart.get(addDays(start, i * 7));
    if (!w || !weekBookable(w)) return false;
  }
  return true;
};

/** The first week at or after `from` where `count` weeks in a row can be booked. */
export const nextFreeStart = (weeks: FeatureWeek[], from: string, count = 1) => {
  for (const w of [...weeks].sort((a, b) => a.week_start.localeCompare(b.week_start))) {
    if (w.week_start < from) continue;
    if (runBookable(weeks, w.week_start, count)) return w.week_start;
  }
  return null;
};

export const PLACEMENTS_FOR: Record<FeatureItemType, FeaturePlacement[]> = {
  listing: ["home", "category"], event: ["events"], occasion: ["events"], special: ["specials"],
};
export const PLACEMENT_LABEL: Record<FeaturePlacement, string> = {
  home: "Home Page", category: "Category Page", events: "Events Page", specials: "Specials Page",
};
export const placementLabel = (p: string, categoryName?: string | null) =>
  p === "category" && categoryName ? categoryName : PLACEMENT_LABEL[p as FeaturePlacement] ?? p;

export const FEATURE_STATUS: Record<FeatureStatus, { label: string; bg: string; fg: string }> = {
  pending: { label: "Waiting for Approval", bg: "#FAEEDA", fg: "#854F0B" },
  approved: { label: "Booked", bg: "#EAF3DE", fg: "#27500A" },
  rejected: { label: "Not Approved", bg: "#FCEBEB", fg: "#791F1F" },
  withdrawn: { label: "Withdrawn", bg: "#F1EFE8", fg: "#6B6A5E" },
  expired: { label: "Expired", bg: "#F1EFE8", fg: "#6B6A5E" },
};
export const featureStatus = (s: string) => FEATURE_STATUS[s as FeatureStatus] ?? FEATURE_STATUS.pending;

/** Payment line for a request card; no checkout exists yet. */
export const paymentLine = (status: string, priceCents: number) => {
  const price = `R${priceCents / 100}`;
  if (status === "pending" || status === "approved") return `${price} · Awaiting payment`;
  return `${price} · Not charged`;
};

type Ranked = { id: string; is_featured?: boolean | null };

/**
 * Paid featuring order. With nothing paid-featured the rows come back unchanged,
 * so the app looks exactly as before. Otherwise up to two manual picks lead, then
 * the paid items in booking order, then everything else in its existing order.
 */
export const applyPaidFeatures = <T extends Ranked>(rows: readonly T[], paidIds: readonly string[]): T[] => {
  if (!paidIds.length) return [...rows];
  const paid = new Set(paidIds);
  const manual = rows.filter((r) => r.is_featured && !paid.has(r.id)).slice(0, MANUAL_CAP);
  const manualIds = new Set(manual.map((r) => r.id));
  const byId = new Map(rows.map((r) => [r.id, r]));
  const paidRows = paidIds.map((id) => byId.get(id)).filter((r): r is T => !!r);
  return [...manual, ...paidRows, ...rows.filter((r) => !manualIds.has(r.id) && !paid.has(r.id))];
};

/**
 * A featured rail (Events, Specials): with nothing paid it is every manual pick,
 * exactly as before; otherwise up to two manual picks, then the paid items.
 */
export const paidFeaturedRail = <T extends Ranked>(candidates: readonly T[], paidIds: readonly string[]): T[] => {
  if (!paidIds.length) return candidates.filter((r) => r.is_featured);
  const paid = new Set(paidIds);
  const ordered = applyPaidFeatures(candidates.filter((r) => r.is_featured || paid.has(r.id)), paidIds);
  const manual = ordered.filter((r) => !paid.has(r.id)).slice(0, MANUAL_CAP);
  return [...manual, ...ordered.filter((r) => paid.has(r.id))];
};
