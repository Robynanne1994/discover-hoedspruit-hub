export const TRADES_AFTER_HOURS_OPTIONS = [
  { key: "after_hours_available", label: "Available After-Hours" },
  { key: "emergency_24hr", label: "24hr Emergencies Availability" },
] as const;

export function matchesTradesAfterHours(listing: Record<string, unknown>, selected: string[]): boolean {
  return selected.every((key) => listing[key] === true);
}

export function tradesAfterHoursCounts(listings: Record<string, unknown>[]) {
  return TRADES_AFTER_HOURS_OPTIONS.map((option) => ({
    ...option,
    count: listings.filter((listing) => matchesTradesAfterHours(listing, [option.key])).length,
  }));
}