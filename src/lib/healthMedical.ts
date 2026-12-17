// Health & Medical listing fields: the fixed choices, the practitioners cell
// ("Name|Title||Name 2|Title 2") and what the listing page shows. The editor,
// the category CSV and the Details tab all read their rules from here.

export const MEDICAL_AID_OPTIONS = ["Direct Billing", "Claim Back", "Private Only", "Selected Schemes"] as const;
export const CONSULTATION_OPTIONS = ["In-person", "Online", "Home Visits"] as const;
export const PATIENT_OPTIONS = ["Babies", "Children", "Teens", "Adults", "Seniors"] as const;
export const APPOINTMENT_POLICY_OPTIONS = ["Appointment Only", "Walk-ins Welcome", "Both"] as const;

export const HEALTH_MEDICAL_OPTION_FIELDS = {
  medical_aid: MEDICAL_AID_OPTIONS,
  consultation_options: CONSULTATION_OPTIONS,
  patients: PATIENT_OPTIONS,
} as const;

export type Practitioner = { name: string; title: string };

const key = (s: string) => s.trim().toLowerCase().replace(/[\s_-]+/g, " ");

/** "Dr A|GP||B|Physio" → [{name, title}]. Entries without a name are dropped. */
export function parsePractitioners(cell: string | null | undefined): Practitioner[] {
  if (!cell) return [];
  return String(cell)
    .split("||")
    .map((entry) => {
      const [name = "", ...rest] = entry.split("|");
      return { name: name.trim(), title: rest.join(" ").trim() };
    })
    .filter((p) => p.name !== "");
}

/** The stored and exported form; null when there is nobody to list. */
export function serialisePractitioners(list: Practitioner[] | null | undefined): string | null {
  const rows = (list ?? [])
    .map((p) => ({ name: (p.name ?? "").trim(), title: (p.title ?? "").trim() }))
    .filter((p) => p.name !== "");
  if (rows.length === 0) return null;
  return rows.map((p) => (p.title ? `${p.name}|${p.title}` : p.name)).join("||");
}

/** The option exactly as it is listed, however it was typed; null when it is not an option. */
export function canonicalOption(value: string, options: readonly string[]): string | null {
  const wanted = key(value);
  return options.find((o) => key(o) === wanted) ?? null;
}

/** Typed values in the options' own order, plus whatever was not an option. */
export function pickOptions(values: readonly string[], options: readonly string[]): { values: string[]; invalid: string[] } {
  const chosen = new Set<string>();
  const invalid: string[] = [];
  for (const raw of values) {
    if (!raw || !raw.trim()) continue;
    const match = canonicalOption(raw, options);
    if (match) chosen.add(match); else invalid.push(raw.trim());
  }
  return { values: options.filter((o) => chosen.has(o)), invalid };
}

const cleanList = (values: readonly string[]): string[] => {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of values) {
    const v = String(raw ?? "").trim();
    if (!v || seen.has(v.toLowerCase())) continue;
    seen.add(v.toLowerCase());
    out.push(v);
  }
  return out;
};

export const HEALTH_MEDICAL_FIELD_NAMES = [
  "practitioners", "medical_aid", "consultation_options", "patients", "appointment_policy", "services",
] as const;
export type HealthMedicalField = (typeof HEALTH_MEDICAL_FIELD_NAMES)[number];

export function isHealthMedicalField(field: string): field is HealthMedicalField {
  return (HEALTH_MEDICAL_FIELD_NAMES as readonly string[]).includes(field);
}

/**
 * A parsed CSV cell → the value to save, or the reason the row keeps what it had.
 * `value` is what the importer's generic parser produced: a string, a list or null.
 */
export function healthMedicalCsvValue(field: HealthMedicalField, value: unknown): { value: unknown } | { error: string } {
  if (field === "practitioners") {
    if (value === null || value === undefined) return { value: null };
    const cell = serialisePractitioners(parsePractitioners(String(value)));
    if (!cell) return { error: "practitioners could not be read, e.g. Dr Jane Smith|General Practitioner||John Dube|Physiotherapist" };
    return { value: cell };
  }
  if (field === "appointment_policy") {
    if (value === null || value === undefined) return { value: null };
    const match = canonicalOption(String(value), APPOINTMENT_POLICY_OPTIONS);
    if (!match) return { error: `appointment_policy must be one of: ${APPOINTMENT_POLICY_OPTIONS.join(", ")}` };
    return { value: match };
  }
  const list = Array.isArray(value) ? value.map(String) : [];
  if (field === "services") return { value: cleanList(list) };
  const options = HEALTH_MEDICAL_OPTION_FIELDS[field];
  const picked = pickOptions(list, options);
  if (picked.invalid.length) {
    return { error: `${field} must only use: ${options.join(", ")} (not ${picked.invalid.join(", ")})` };
  }
  return { value: picked.values };
}

/** "Both" reads as nothing on its own, so the page spells out the two things it means. */
export function appointmentPolicyLines(policy: string | null | undefined): string[] {
  const match = policy ? canonicalOption(policy, APPOINTMENT_POLICY_OPTIONS) : null;
  if (!match) return [];
  if (match === "Both") return ["By Appointment", "Walk-ins Welcome"];
  return [match];
}
