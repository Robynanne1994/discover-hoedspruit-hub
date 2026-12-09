import { parseISODateLocal } from "@/lib/eventDates";
import { getOccasionTimeSlots, isOccasionBookingClosed } from "@/lib/occasionDetail";
import { isOccasionActive, occasionToday } from "@/lib/occasionVisibility";

/**
 * Occasions shown on the Events page travel as event-shaped items so the shared
 * tag, price, search, date-pill and month-group rules apply unchanged.
 * `_kind` keeps them apart wherever the two must differ.
 */
export type ListingTab = "all" | "events" | "occasions";

export const OCCASION_INTRO = "Special menus, set lunches and one-off things to book at local spots.";

export function parseListingTab(raw: string | null): ListingTab {
  return raw === "events" || raw === "occasions" ? raw : "all";
}

/** With no upcoming occasions the tab disappears and All means events only. */
export function effectiveListingTab(tab: ListingTab, hasOccasions: boolean): ListingTab {
  return hasOccasions ? tab : "events";
}

export function isOccasionItem(item: any): boolean {
  return item?._kind === "occasion";
}

/** Which kinds a tab shows. */
export function tabIncludes(tab: ListingTab, item: any): boolean {
  if (tab === "all") return true;
  return tab === "occasions" ? isOccasionItem(item) : !isOccasionItem(item);
}

/** An occasion needs booking when it says so or carries a booking link. */
export function occasionRequiresBooking(o: any): boolean {
  return !!o?.booking_required || (o?.booking_links ?? []).some((l: string) => !!l?.trim());
}

/** The date the list sorts and filters by: today while a run is on, else its start. */
export function occasionListDate(o: any, now = new Date()): Date | null {
  const start = parseISODateLocal(o?.start_date);
  if (!start) return null;
  const end = parseISODateLocal(o?.end_date) ?? start;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return start < today && end >= today ? today : start;
}

/** Shape an occasion row into an Events page item. */
export function toOccasionItem(o: any, now = new Date()) {
  const tags: string[] = (o?.tags ?? []).filter((t: string) => !!t?.trim());
  return {
    ...o,
    _kind: "occasion" as const,
    tag: tags.join("|") || null,
    sub_tag_1: null,
    sub_tag_2: null,
    recurrence: null,
    booking_link: occasionRequiresBooking(o) ? "occasion" : "",
    _parsed: occasionListDate(o, now),
  };
}

/** Only active occasions within their Show Until date reach the page. */
export function visibleOccasions<T extends { is_active?: boolean | null; show_until?: string | null }>(
  rows: T[],
  today = occasionToday(),
): T[] {
  return rows.filter((o) => isOccasionActive(o, today));
}

/** "Multiple times" for several slots, the one slot as written, else the start time. */
export function occasionTimeLine(o: any, fmt: (t: string) => string): string {
  const slots = getOccasionTimeSlots(o ?? {});
  if (slots.length > 1) return "Multiple times";
  if (slots.length === 1) return slots[0];
  return o?.start_time ? fmt(o.start_time) : "";
}

const MONTHS_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Book by 15 Dec" while open, "Bookings closed" once passed, null with no deadline. */
export function occasionDeadlineLine(o: any, today = occasionToday()): string | null {
  const iso = o?.booking_deadline?.slice(0, 10);
  if (!iso) return null;
  if (isOccasionBookingClosed(o, today)) return "Bookings closed";
  const d = parseISODateLocal(iso);
  return d ? `Book by ${d.getDate()} ${MONTHS_SHORT[d.getMonth()]}` : null;
}
