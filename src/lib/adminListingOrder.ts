/** Group inactive rows first without changing the existing order within either group. */
export function sortAdminListings<T extends { is_active?: boolean | null }>(listings: T[]): T[] {
  return [
    ...listings.filter((listing) => listing.is_active === false),
    ...listings.filter((listing) => listing.is_active !== false),
  ];
}