/**
 * Wording and small rules for the Search page, kept apart from the page so
 * they can be tested and changed in one place.
 */

/** The words in the Home search bar and the Search page's input. */
export const SEARCH_PLACEHOLDER = "Search places, food & events";

/** Shown on the All tab before anything is typed. Edit this list to change the chips. */
export const POPULAR_SEARCHES = ["Pizza", "Coffee", "Pharmacy", "Car Wash", "Game Drives", "Kids Activities"] as const;

/** How many rows each group shows on the All tab before "See All". */
export const GROUP_ROW_CAP = 4;

/** How long typing rests before a search runs. */
export const SEARCH_DEBOUNCE_MS = 250;

const clean = (v?: string | null) => (v ?? "").trim();

/**
 * Why a listing matched, when it was not its title. Only menu items, cuisines
 * and subcategories earn a chip; a description or any other field shows none.
 */
export function matchChipLabel(field?: string | null, value?: string | null): string | null {
  const v = clean(value);
  if (!v) return null;
  if (field === "foods") return `Menu: ${v}`;
  if (field === "cuisine") return `Cuisine: ${v}`;
  if (field === "subcategory") return v;
  return null;
}

/** "Restaurants & Cafés · Bosveld Village"; either part alone when the other is missing. */
export function listingSubtitle(category?: string | null, location?: string | null): string | null {
  return [clean(category), clean(location)].filter(Boolean).join(" · ") || null;
}

/** "Special · business name", or just "Special" when no business is named. */
export function specialSubtitle(businessName?: string | null): string {
  return ["Special", clean(businessName)].filter(Boolean).join(" · ");
}

/** The All tab shows the first few rows of a group and offers the rest behind "See All". */
export function capGroupRows<T>(rows: T[], total: number): { shown: T[]; hasMore: boolean } {
  return { shown: rows.slice(0, GROUP_ROW_CAP), hasMore: Math.max(total, rows.length) > GROUP_ROW_CAP };
}

export const seeAllLabel = (total: number, noun: string) => `See All ${total} ${noun}`;

export const foundLabel = (total: number) => `${total} found`;

/** The All pill counts every group the All tab shows; a group still loading counts as none. */
export const sumCounts = (counts: Array<number | null | undefined>) =>
  counts.reduce<number>((sum, n) => sum + (n ?? 0), 0);

/** The true number of matches: the database's total when it gave one, else the rows in hand. */
export function totalOf(rows?: Array<{ total_count?: number | string | null }> | null): number {
  if (!rows?.length) return 0;
  const n = Number(rows[0].total_count);
  return Number.isFinite(n) && n > 0 ? n : rows.length;
}
