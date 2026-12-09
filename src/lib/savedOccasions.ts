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
