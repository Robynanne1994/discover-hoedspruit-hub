export interface AdminSubcategoryOption {
  id: string;
  title: string;
  category_id: string;
}

/** Every subcategory belongs in the editor, whether or not a listing uses it yet. */
export function adminSubcategoriesForCategory<T extends AdminSubcategoryOption>(
  subcategories: T[],
  categoryId: string,
): T[] {
  return subcategories
    .filter((subcategory) => subcategory.category_id === categoryId)
    .sort((a, b) =>
      a.title.localeCompare(b.title, "en", { sensitivity: "base" }) || a.id.localeCompare(b.id),
    );
}

/** Split one A–Z list down columns, rather than placing successive items across rows. */
export function adminSubcategoryColumns<T>(items: T[], columnCount = 3): T[][] {
  if (items.length === 0) return [];
  const rowsPerColumn = Math.ceil(items.length / columnCount);
  return Array.from({ length: columnCount }, (_, column) =>
    items.slice(column * rowsPerColumn, (column + 1) * rowsPerColumn),
  );
}
