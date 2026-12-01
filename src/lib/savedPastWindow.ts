/** Saved past events and expired deals stay listed for three months, then drop off. */
export const PAST_WINDOW_MONTHS = 3;

export function pastWindowStart(now = new Date()): number {
  const d = new Date(now);
  d.setMonth(d.getMonth() - PAST_WINDOW_MONTHS);
  return d.getTime();
}

/** True when the moment has passed but no more than three months ago. */
export function inPastWindow(endedAt: number | null | undefined, now = new Date()): boolean {
  if (endedAt == null || Number.isNaN(endedAt)) return false;
  return endedAt < now.getTime() && endedAt >= pastWindowStart(now);
}

/**
 * When a saved special ended: its Valid Until date, or for an always-valid
 * deal the moment the admin switched it off. Null while it is still running.
 */
export function specialEndedAt(s: { valid_until?: string | null; is_active?: boolean | null; deactivated_at?: string | null }, now = new Date()): number | null {
  if (s.valid_until) {
    const t = new Date(s.valid_until).getTime();
    if (t < now.getTime()) return t;
  }
  if (s.is_active === false) return s.deactivated_at ? new Date(s.deactivated_at).getTime() : null;
  return null;
}
