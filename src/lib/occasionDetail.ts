import { buildBookingHref, type BookingLinkType } from "@/lib/bookingLink";
import { parseISODateLocal } from "@/lib/eventDates";
import { occasionToday } from "@/lib/occasionVisibility";

export type OccasionStatus = "upcoming" | "today" | "past";

export interface OccasionStatusFields {
  start_date?: string | null;
  end_date?: string | null;
}

export interface OccasionBookingFields extends OccasionStatusFields {
  booking_deadline?: string | null;
  booking_links?: string[] | null;
  booking_link_types?: string[] | null;
  booking_link_labels?: string[] | null;
}

export interface OccasionTimeSlotFields {
  time_slot_labels?: string[] | null;
  time_slots?: string[] | null;
}

export interface OccasionBookingEntry {
  link: string;
  label: string | null;
  href: string;
  type: BookingLinkType;
  external: boolean;
}

export type MenuLine =
  | { kind: "blank" }
  | { kind: "heading"; text: string }
  | { kind: "line"; segments: Array<{ text: string; bold: boolean }> };

/** Pipe positions keep each custom menu title paired with its own link. */
export function getOccasionMenuLinks(occasion: { menu_link?: string | null; menu_link_label?: string | null }): Array<{ href: string; label: string }> {
  const labels = (occasion.menu_link_label ?? "").split("|");
  return (occasion.menu_link ?? "").split("|").flatMap((raw, i) => {
    const link = raw.trim();
    if (!link || link === "-") return [];
    const href = /^https?:\/\//i.test(link) ? link : `https://${link.replace(/^\/+/, "")}`;
    return [{ href, label: labels[i]?.trim() && labels[i].trim() !== "-" ? labels[i].trim() : "View Full Menu" }];
  });
}

const MONTHS_LONG = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/** Johannesburg calendar-date status for an occasion's title sheet. */
export function getOccasionStatus(
  occasion: OccasionStatusFields,
  today = occasionToday(),
): OccasionStatus {
  const start = occasion.start_date?.slice(0, 10) || null;
  const end = occasion.end_date?.slice(0, 10) || start;
  if (!start || !end) return "upcoming";
  if (today > end) return "past";
  if (today >= start && today <= end) return "today";
  return "upcoming";
}

export function occasionStatusLabel(status: OccasionStatus): string {
  switch (status) {
    case "today":
      return "Happening Today";
    case "past":
      return "Occasion has Passed";
    default:
      return "Upcoming";
  }
}

/** Bookings close once the occasion has passed or its booking deadline is before today (SAST). */
export function isOccasionBookingClosed(
  occasion: OccasionBookingFields,
  today = occasionToday(),
): boolean {
  if (getOccasionStatus(occasion, today) === "past") return true;
  const deadline = occasion.booking_deadline?.slice(0, 10) || null;
  return !!deadline && deadline < today;
}

export function formatIsoDateLong(iso: string | null | undefined): string | null {
  const d = parseISODateLocal(iso);
  if (!d) return null;
  return `${d.getDate()} ${MONTHS_LONG[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatOccasionTimeSlot(
  label: string | null | undefined,
  slot: string | null | undefined,
): string | null {
  const l = (label || "").trim();
  const s = (slot || "").trim();
  if (l && s) return `${l}: ${s}`;
  return l || s || null;
}

export function getOccasionTimeSlots(occasion: OccasionTimeSlotFields): string[] {
  const labels = Array.isArray(occasion.time_slot_labels) ? occasion.time_slot_labels : [];
  const slots = Array.isArray(occasion.time_slots) ? occasion.time_slots : [];
  const count = Math.max(labels.length, slots.length);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const formatted = formatOccasionTimeSlot(labels[i], slots[i]);
    if (formatted) out.push(formatted);
  }
  return out;
}

export function getOccasionBookingRows(occasion: OccasionBookingFields): OccasionBookingEntry[] {
  const links = Array.isArray(occasion.booking_links) ? occasion.booking_links : [];
  const types = Array.isArray(occasion.booking_link_types) ? occasion.booking_link_types : [];
  const labels = Array.isArray(occasion.booking_link_labels) ? occasion.booking_link_labels : [];
  const out: OccasionBookingEntry[] = [];
  for (let i = 0; i < links.length; i++) {
    const link = (links[i] || "").trim();
    if (!link) continue;
    const built = buildBookingHref(link, types[i] || null);
    if (!built) continue;
    const label = (labels[i] || "").trim() || null;
    out.push({ link, label, href: built.href, type: built.type, external: built.external });
  }
  return out;
}

/**
 * Parses occasion menu text: lines wrapped entirely in **bold** become bold
 * headings, blank lines stay as visual breaks, and inline **bold** is kept.
 */
export function parseMenuLines(raw: string | null | undefined): MenuLine[] {
  if (!raw || !raw.trim()) return [];
  const lines = raw.replace(/\r\n?/g, "\n").split("\n");
  return lines.map((line) => {
    const trimmed = line.trim();
    if (!trimmed) return { kind: "blank" };
    const fullBold = trimmed.match(/^\*\*(.+?)\*\*$/);
    if (fullBold && !fullBold[1].includes("**")) {
      return { kind: "heading", text: fullBold[1].trim() };
    }
    const segments: Array<{ text: string; bold: boolean }> = [];
    const re = /\*\*(.+?)\*\*/g;
    let last = 0;
    let m: RegExpExecArray | null;
    while ((m = re.exec(trimmed)) !== null) {
      if (m.index > last) segments.push({ text: trimmed.slice(last, m.index), bold: false });
      segments.push({ text: m[1], bold: true });
      last = re.lastIndex;
    }
    if (last < trimmed.length) segments.push({ text: trimmed.slice(last), bold: false });
    return { kind: "line", segments };
  });
}

export function matchListingIdByTitle(
  linkedListing: string | null | undefined,
  listingsByLowerTitle: Map<string, string>,
): string | null {
  const key = (linkedListing || "").trim().toLowerCase();
  if (!key) return null;
  return listingsByLowerTitle.get(key) ?? null;
}