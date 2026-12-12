export type AccommodationParentField = "has_breakfast" | "has_airport_shuttle";

export const ACCOMMODATION_DEPENDENTS = {
  has_breakfast: "breakfast_included",
  has_airport_shuttle: "airport_shuttle_free",
} as const;

/** Free/included options only make sense while their parent service is Yes. */
export function accommodationDependentDisabled(parent: boolean | null | undefined): boolean {
  return parent !== true;
}

/** Preserve the selected value only for an enabled dependency; otherwise save N/A. */
export function accommodationDependentValue(
  parent: boolean | null | undefined,
  value: boolean | null | undefined,
): boolean | null {
  return parent === true ? value ?? null : null;
}

/** Changing a parent away from Yes resets its dependent setting in the same form update. */
export function accommodationParentUpdate(
  parent: AccommodationParentField,
  value: boolean | null,
): Record<string, boolean | null> {
  return value === true ? {} : { [ACCOMMODATION_DEPENDENTS[parent]]: null };
}
