type TreatmentListing = { treatment_filters?: string[] | null };

export function treatmentLabels(listing: TreatmentListing): Map<string, string> {
  const labels = new Map<string, string>();
  for (const raw of listing.treatment_filters ?? []) {
    for (const part of raw.split("|")) {
      const label = part.trim();
      if (label && label !== "-" && !labels.has(label.toLowerCase())) {
        labels.set(label.toLowerCase(), label);
      }
    }
  }
  return labels;
}

export function matchesTreatmentFilters(listing: TreatmentListing, selected: string[]): boolean {
  if (selected.length === 0) return true;
  const labels = treatmentLabels(listing);
  return selected.some((key) => labels.has(key.trim().toLowerCase()));
}

/** Shared editor choices, including an unsaved custom value on the open listing. */
export function treatmentChoiceOptions(all: TreatmentListing[], selected: string[] = []) {
  const labels = new Map<string, string>();
  [...all, { treatment_filters: selected }].forEach((listing) => {
    treatmentLabels(listing).forEach((label, key) => {
      if (!labels.has(key)) labels.set(key, label);
    });
  });
  return Array.from(labels, ([key, label]) => ({ key, label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

/** Selecting an existing choice must not create a case-only duplicate chip. */
export function addTreatmentChoice(selected: string[], choice: string): string[] {
  const label = choice.trim();
  if (!label || selected.some((item) => item.trim().toLowerCase() === label.toLowerCase())) {
    return selected;
  }
  return [...selected, label];
}

export function treatmentFilterOptions(all: TreatmentListing[], pool: TreatmentListing[]) {
  const labels = new Map<string, string>();
  const counts = new Map<string, number>();
  all.forEach((listing) => treatmentLabels(listing).forEach((label, key) => {
    if (!labels.has(key)) labels.set(key, label);
  }));
  pool.forEach((listing) => treatmentLabels(listing).forEach((_, key) => {
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }));
  return Array.from(labels, ([key, label]) => ({ key, label, count: counts.get(key) ?? 0 }))
    .sort((a, b) => a.label.localeCompare(b.label));
}