export interface AdminSubcategoryOption {
  id: string;
  title: string;
  category_id: string;
}

export function subcategoryNameKey(title: string): string {
  return title.trim().replace(/\s+/g, " ").toLowerCase();
}

/** Show one choice per name and category, preferring an already-selected ID. */
export function adminSubcategoriesForCategory<T extends AdminSubcategoryOption>(
  subcategories: T[],
  categoryId: string,
  selectedIds: string[] = [],
): T[] {
  const choices = subcategories
    .filter((subcategory) => subcategory.category_id === categoryId)
    .sort((a, b) =>
      a.title.localeCompare(b.title, "en", { sensitivity: "base" }) || a.id.localeCompare(b.id),
    );
  const unique = new Map<string, T>();
  const selected = new Set(selectedIds);
  for (const choice of choices) {
    const key = subcategoryNameKey(choice.title);
    const current = unique.get(key);
    if (!current || (!selected.has(current.id) && selected.has(choice.id))) {
      unique.set(key, choice);
    }
  }
  return [...unique.values()];
}

/** Unticking a grouped choice clears all its saved aliases, not other categories. */
export function toggleAdminSubcategory(
  subcategories: AdminSubcategoryOption[], selectedIds: string[], id: string,
): string[] {
  const choice = subcategories.find((sub) => sub.id === id);
  const aliases = new Set(choice ? subcategories.filter((sub) =>
    sub.category_id === choice.category_id && subcategoryNameKey(sub.title) === subcategoryNameKey(choice.title),
  ).map((sub) => sub.id) : [id]);
  return selectedIds.some((selected) => aliases.has(selected))
    ? selectedIds.filter((selected) => !aliases.has(selected))
    : [...selectedIds, id];
}

/** Split one A–Z list down columns, rather than placing successive items across rows. */
export function adminSubcategoryColumns<T>(items: T[], columnCount = 3): T[][] {
  if (items.length === 0) return [];
  const rowsPerColumn = Math.ceil(items.length / columnCount);
  return Array.from({ length: columnCount }, (_, column) =>
    items.slice(column * rowsPerColumn, (column + 1) * rowsPerColumn),
  );
}
