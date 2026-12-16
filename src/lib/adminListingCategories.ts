type CategoryLink = { listing_id: string; category_id: string };
type PageResult = { data: CategoryLink[] | null; error: { message: string } | null };

/** Read until an empty page, including when the service returns less than requested. */
export async function readListingCategoryLinks(
  readPage: (from: number, to: number) => PromiseLike<PageResult>,
): Promise<CategoryLink[]> {
  const links: CategoryLink[] = [];
  for (;;) {
    const { data, error } = await readPage(links.length, links.length + 499);
    if (error) throw new Error(error.message);
    if (!data?.length) return links;
    links.push(...data);
  }
}

export function adminListingCategoryNames(
  listings: { id: string; category_id?: string | null }[],
  links: CategoryLink[],
  categories: { id: string; title: string }[],
): Map<string, string[]> {
  const titles = new Map(categories.map((category) => [category.id, category.title]));
  const names = new Map<string, Set<string>>();
  const add = (listingId: string, categoryId?: string | null) => {
    const title = categoryId && titles.get(categoryId);
    if (!title) return;
    if (!names.has(listingId)) names.set(listingId, new Set());
    names.get(listingId)!.add(title);
  };
  links.forEach((link) => add(link.listing_id, link.category_id));
  listings.forEach((listing) => add(listing.id, listing.category_id));
  return new Map([...names].map(([id, titles]) => [id, [...titles]]));
}