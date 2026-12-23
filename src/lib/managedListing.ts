// Business portal listing edits: the form shape, the save payload (same data
// shape the admin editor writes) and the checks save_managed_listing repeats.
import { parseSpecialHoursSets, serializeSpecialHoursSets, type SpecialHoursSet } from "@/lib/specialHours";
import { parseAdditionalHours } from "@/lib/openHours";
import { isValidPublicHolidayHours, publicHolidayFormValues, serializePublicHolidayForSets } from "@/lib/publicHolidayHours";

export const PORTAL_DAYS = ["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"] as const;
export const LONG_DESCRIPTION_MAX = 4000;

export type HoursSetForm = { label: string; hours: Record<string, string> };

export type ManagedForm = {
  long_description: string;
  opening_hours: Record<string, string>;
  opening_hours_label: string;
  additional_hours: HoursSetForm[];
  /** One value per set of hours, main hours first. */
  public_holiday_hours: string[];
  special_sets: SpecialHoursSet[];
  contact_emails: string[]; contact_email_labels: string[];
  phone: string; phone_label: string; additional_phones: string[]; additional_phone_labels: string[];
  whatsapp: string; whatsapp_label: string; additional_whatsapps: string[]; additional_whatsapp_labels: string[];
  website: string; website_label: string; additional_websites: string[]; additional_website_labels: string[];
  facebook: string; instagram: string; other_socials: string[]; other_socials_labels: string[];
};

/** Value list -> its labels list. Saved together, always the same length. */
export const LABEL_PAIRS: Record<string, string> = {
  contact_emails: "contact_email_labels",
  additional_phones: "additional_phone_labels",
  additional_whatsapps: "additional_whatsapp_labels",
  additional_websites: "additional_website_labels",
  other_socials: "other_socials_labels",
};

const emptyWeek = () => Object.fromEntries(PORTAL_DAYS.map((d) => [d, ""])) as Record<string, string>;
const arr = (v: unknown): string[] => (Array.isArray(v) ? v.map((x) => (typeof x === "string" ? x : "")) : []);

/** Labels padded or trimmed to the values' length, so a group always saves even. */
export const alignLabels = (values: string[], labels: string[]): string[] =>
  values.map((_, i) => labels[i] ?? "");

export function formFromListing(l: Record<string, unknown>): ManagedForm {
  const s = (k: string) => (typeof l[k] === "string" ? (l[k] as string) : "");
  const hours = (l.opening_hours && typeof l.opening_hours === "object" ? l.opening_hours : {}) as Record<string, string>;
  const pair = (v: string) => {
    const values = arr(l[v]);
    return { values, labels: alignLabels(values, arr(l[LABEL_PAIRS[v]])) };
  };
  const ph = pair("additional_phones"), wa = pair("additional_whatsapps"), we = pair("additional_websites"), so = pair("other_socials"), em = pair("contact_emails");
  return {
    long_description: s("long_description"),
    opening_hours: { ...emptyWeek(), ...hours },
    opening_hours_label: s("opening_hours_label"),
    additional_hours: parseAdditionalHours(l.additional_hours).map((set) => ({ label: set.label, hours: { ...emptyWeek(), ...set.hours } })),
    public_holiday_hours: publicHolidayFormValues(l.public_holiday_hours, 1 + parseAdditionalHours(l.additional_hours).length),
    special_sets: parseSpecialHoursSets(l.special_hours_label, l.special_open_hours),
    contact_emails: em.values, contact_email_labels: em.labels,
    phone: s("phone"), phone_label: s("phone_label"), additional_phones: ph.values, additional_phone_labels: ph.labels,
    whatsapp: s("whatsapp"), whatsapp_label: s("whatsapp_label"), additional_whatsapps: wa.values, additional_whatsapp_labels: wa.labels,
    website: s("website"), website_label: s("website_label"), additional_websites: we.values, additional_website_labels: we.labels,
    facebook: s("facebook"), instagram: s("instagram"), other_socials: so.values, other_socials_labels: so.labels,
  };
}

/** Same cleaning as the admin editor: blank days dropped, empty sets removed, unnamed sets called "Hours N". */
export const cleanHoursSets = (sets: HoursSetForm[]): HoursSetForm[] =>
  sets
    .map((set) => ({
      label: (set.label || "").trim(),
      hours: Object.fromEntries(PORTAL_DAYS.map((d) => [d, (set.hours?.[d] || "").trim()]).filter(([, v]) => v)) as Record<string, string>,
    }))
    .filter((set) => Object.keys(set.hours).length > 0)
    .map((set, i) => ({ label: set.label || `Hours ${i + 2}`, hours: set.hours }));

/** Blank values are dropped with their label, so the two lists stay the same length. */
const cleanPair = (values: string[], labels: string[]) => {
  const v: string[] = [], l: string[] = [];
  values.forEach((raw, i) => {
    const t = (raw || "").trim();
    if (!t) return;
    v.push(t);
    l.push((labels[i] || "").trim());
  });
  return [v, l] as const;
};

/** Every instant field, in the shape the admin editor saves. */
export function buildManagedPayload(f: ManagedForm): Record<string, unknown> {
  const [ce, cel] = cleanPair(f.contact_emails, f.contact_email_labels);
  const [ap, apl] = cleanPair(f.additional_phones, f.additional_phone_labels);
  const [aw, awl] = cleanPair(f.additional_whatsapps, f.additional_whatsapp_labels);
  const [aws, awsl] = cleanPair(f.additional_websites, f.additional_website_labels);
  const [os, osl] = cleanPair(f.other_socials, f.other_socials_labels);
  const sets = cleanHoursSets(f.additional_hours);
  const special = serializeSpecialHoursSets(f.special_sets);
  return {
    long_description: f.long_description || null,
    opening_hours: f.opening_hours,
    opening_hours_label: f.opening_hours_label.trim() || null,
    additional_hours: sets.length ? sets : null,
    public_holiday_hours: serializePublicHolidayForSets(f.public_holiday_hours ?? [], f.additional_hours) || null,
    special_hours_label: special.labels || null,
    special_open_hours: special.hours || null,
    contact_emails: ce, contact_email_labels: cel,
    phone: f.phone.trim() || null, phone_label: f.phone_label.trim() || null,
    additional_phones: ap, additional_phone_labels: apl,
    whatsapp: f.whatsapp.trim() || null, whatsapp_label: f.whatsapp_label.trim() || null,
    additional_whatsapps: aw, additional_whatsapp_labels: awl,
    website: f.website.trim() || null, website_label: f.website_label.trim() || null,
    additional_websites: aws, additional_website_labels: awsl,
    facebook: f.facebook.trim() || null, instagram: f.instagram.trim() || null,
    other_socials: os, other_socials_labels: osl,
  };
}

/** Only the keys that changed, plus the other half of any changed label pair. */
export function changedFields(initial: ManagedForm, next: ManagedForm): Record<string, unknown> {
  const a = buildManagedPayload(initial), b = buildManagedPayload(next);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(b)) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out[k] = b[k];
  for (const [v, l] of Object.entries(LABEL_PAIRS)) {
    if (v in out || l in out) { out[v] = b[v]; out[l] = b[l]; }
  }
  return out;
}

export const isValidLink = (v: unknown): boolean =>
  v == null || v === "" || (typeof v === "string" && /^https?:\/\/\S+$/i.test(v) && v.length <= 500);
export const isValidPhone = (v: unknown): boolean =>
  v == null || v === "" || (typeof v === "string" && /^[0-9 +()-]+$/.test(v) && v.length <= 40);

const LINK_ERR = "Links must start with https:// or http:// and have no spaces";
const PHONE_ERR = "Numbers may only contain digits, spaces, +, ( ) and -";

/** Same checks as save_managed_listing, run only on the keys being saved. */
export function validateChanges(changes: Record<string, unknown>): string[] {
  const errors = new Set<string>();
  const list = (v: unknown) => (Array.isArray(v) ? v : []);
  for (const [k, v] of Object.entries(changes)) {
    if (["website", "facebook", "instagram"].includes(k) && !isValidLink(v)) errors.add(LINK_ERR);
    if (["additional_websites", "other_socials"].includes(k) && !list(v).every(isValidLink)) errors.add(LINK_ERR);
    if (["phone", "whatsapp"].includes(k) && !isValidPhone(v)) errors.add(PHONE_ERR);
    if (["additional_phones", "additional_whatsapps"].includes(k) && !list(v).every(isValidPhone)) errors.add(PHONE_ERR);
    if (k === "contact_emails" && (!Array.isArray(v) || !v.every((email) => typeof email === "string" && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)))) errors.add("Enter a valid email address");
  }
  if ("public_holiday_hours" in changes && !isValidPublicHolidayHours(changes.public_holiday_hours)) errors.add("Public holiday hours could not be read");
  if ("long_description" in changes && String(changes.long_description ?? "").length > LONG_DESCRIPTION_MAX) errors.add(`Long description is limited to ${LONG_DESCRIPTION_MAX} characters`);
  for (const [v, l] of Object.entries(LABEL_PAIRS)) {
    if (!(v in changes) && !(l in changes)) continue;
    if (!(v in changes && l in changes) || list(changes[v]).length !== list(changes[l]).length) errors.add("Each extra contact needs its own label slot");
  }
  return [...errors];
}

// ----- Changes that need approval -----
export const APPROVAL_FIELDS = ["title", "email", "email_label", "additional_emails", "additional_email_labels", "location", "google_maps_link"] as const;
export type DetailsForm = { title: string; email: string; email_label: string; additional_emails: string[]; additional_email_labels: string[]; location: string; google_maps_link: string };

export function detailsFromListing(l: Record<string, unknown>): DetailsForm {
  const s = (k: string) => (typeof l[k] === "string" ? (l[k] as string) : "");
  const emails = arr(l.additional_emails);
  return {
    title: s("title"), email: s("email"), email_label: s("email_label"),
    additional_emails: emails, additional_email_labels: alignLabels(emails, arr(l.additional_email_labels)),
    location: s("location"), google_maps_link: s("google_maps_link"),
  };
}

const detailsPayload = (d: DetailsForm) => {
  const [ae, ael] = cleanPair(d.additional_emails, d.additional_email_labels);
  return {
    title: d.title.trim(), email: d.email.trim() || null, email_label: d.email_label.trim() || null,
    additional_emails: ae, additional_email_labels: ael,
    location: d.location.trim() || null, google_maps_link: d.google_maps_link.trim() || null,
  } as Record<string, unknown>;
};

/** The requested approval changes: only fields that differ, emails and their labels together. */
export function detailsRequest(initial: DetailsForm, next: DetailsForm): Record<string, unknown> {
  const a = detailsPayload(initial), b = detailsPayload(next);
  const out: Record<string, unknown> = {};
  for (const k of APPROVAL_FIELDS) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) out[k] = b[k];
  if ("additional_emails" in out || "additional_email_labels" in out) {
    out.additional_emails = b.additional_emails; out.additional_email_labels = b.additional_email_labels;
  }
  return out;
}

export const APPROVAL_FIELD_LABELS: Record<string, string> = {
  title: "Business Name", email: "Email", email_label: "Email Label",
  additional_emails: "Other Emails", additional_email_labels: "Other Email Labels",
  location: "Location", google_maps_link: "Google Maps Link",
};

// ----- Master sheet import -----
/** Claimed listings (any manager) are never written by a CSV import. */
export function splitClaimed<T>(items: T[], idOf: (item: T) => string | null | undefined, claimed: Set<string>) {
  const keep: T[] = [], skipped: T[] = [];
  for (const it of items) {
    const id = idOf(it);
    (id && claimed.has(id) ? skipped : keep).push(it);
  }
  return { keep, skipped };
}

export const skippedClaimedMessage = (names: string[]) =>
  `Skipped ${names.length} claimed listing${names.length === 1 ? "" : "s"}: ${names.join(", ")}`;
