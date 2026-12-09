export interface OccasionVisibilityFields {
  show_until?: string | null;
  is_active?: boolean | null;
}

/** Occasion dates follow the Johannesburg calendar, wherever the admin is. */
export function occasionToday(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Johannesburg",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Show Until is inclusive: the occasion becomes past on the following day. */
export function isPastOccasion(
  occasion: OccasionVisibilityFields,
  today = occasionToday(),
): boolean {
  return !!occasion.show_until && occasion.show_until.slice(0, 10) < today;
}

/** Public activity is date-gated as well as controlled by the admin switch. */
export function isOccasionActive(
  occasion: OccasionVisibilityFields,
  today = occasionToday(),
): boolean {
  return !!occasion.is_active && !isPastOccasion(occasion, today);
}
