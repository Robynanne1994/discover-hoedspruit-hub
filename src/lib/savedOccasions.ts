import { supabase } from "@/integrations/supabase/client";
import { visibleOccasions } from "@/lib/occasionListing";
import { occasionToday } from "@/lib/occasionVisibility";

export const SAVED_OCCASION_COLUMNS =
  "id, title, location, date, start_date, end_date, start_time, show_until, is_active, image_url, poster_image_url, detail_image_url, homepage_image_url, saved_image_url, search_image_url";

/** Saved occasions that are still active and within Show Until; others drop out quietly. */
export async function fetchSavedOccasions(ids: string[]): Promise<Record<string, any>> {
  if (!ids.length) return {};
  const { data } = await (supabase as any)
    .from("occasions")
    .select(SAVED_OCCASION_COLUMNS)
    .eq("is_active", true)
    .in("id", ids);
  return Object.fromEntries(visibleOccasions((data || []) as any[], occasionToday()).map((o: any) => [o.id, o]));
}

/** Last day the occasion runs, as YYYY-MM-DD. */
export function occasionEndIso(o: any): string | null {
  const v = o?.end_date || o?.start_date || o?.date;
  return v ? String(v).slice(0, 10) : null;
}

/** The occasion's date has gone by (Johannesburg calendar). */
export function isOccasionOver(o: any, today = occasionToday()): boolean {
  const end = occasionEndIso(o);
  return !!end && end < today;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Whole days between two YYYY-MM-DD dates, ignoring the clock. */
function daysBetween(from: string, to: string): number {
  const n = (iso: string) => Math.floor(new Date(`${iso.slice(0, 10)}T00:00:00Z`).getTime() / DAY_MS);
  return n(to) - n(from);
}

/** "2026-12-26" -> "26 Dec" */
function shortDate(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  });
}

/** "2026-12-12" -> "Saturday" */
function weekdayName(iso: string): string {
  return new Date(`${iso.slice(0, 10)}T00:00:00Z`).toLocaleDateString("en-GB", {
    weekday: "long",
    timeZone: "UTC",
  });
}

export interface SavedOccasionBar {
  /** Bold lead: how soon the occasion runs. */
  head: string;
  /** Trailing detail: the last day, when the run spans more than one. */
  detail: string | null;
}

/**
 * The saved card's foot strip, in the same words the saved event card uses for
 * its countdown. Null once the occasion's last day has gone by — the card then
 * wears the "Ended" badge on its picture instead, like an ended event.
 */
export function savedOccasionBar(o: any, today = occasionToday()): SavedOccasionBar | null {
  const start = (o?.start_date || o?.date || "").slice(0, 10) || null;
  const end = occasionEndIso(o);
  if (!start || !end || isOccasionOver(o, today)) return null;
  const multiDay = end !== start;
  const detail = multiDay ? `Until ${shortDate(end)}` : null;
  if (today >= start) return { head: multiDay ? "Now" : "Today", detail };
  const days = daysBetween(today, start);
  if (days === 1) return { head: "Tomorrow", detail };
  if (days < 7) return { head: `This ${weekdayName(start)}`, detail };
  return { head: `In ${days} Days`, detail };
}
