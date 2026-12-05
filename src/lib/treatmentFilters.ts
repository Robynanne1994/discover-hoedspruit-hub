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