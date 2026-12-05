export const SHOPPING_SERVICE_OPTIONS = [
  { key: "shop_in-store", label: "Shop In-Store" },
  { key: "order_online", label: "Order Online" },
  { key: "delivery_available", label: "Delivery" },
] as const;

export function matchesShoppingOptions(listing: Record<string, unknown>, selected: string[]): boolean {
  return selected.every((key) => listing[key] === true);
}

export function shoppingOptionCounts(listings: Record<string, unknown>[]) {
  return SHOPPING_SERVICE_OPTIONS.map((option) => ({
    ...option,
    count: listings.filter((listing) => matchesShoppingOptions(listing, [option.key])).length,
  }));
}