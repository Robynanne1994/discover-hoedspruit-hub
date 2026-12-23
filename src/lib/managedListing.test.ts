import { describe, it, expect } from "vitest";
import { serializeSpecialHoursSets } from "@/lib/specialHours";
import { sanitizeContactArray } from "@/lib/contacts";
import { serializePublicHolidayForSets } from "@/lib/publicHolidayHours";
import {
  alignLabels, buildManagedPayload, changedFields, cleanHoursSets, detailsFromListing, detailsRequest,
  formFromListing, splitClaimed, skippedClaimedMessage, validateChanges, type ManagedForm,
} from "./managedListing";

const listing = {
  long_description: "Long",
  opening_hours: { monday: "08:00 - 17:00", tuesday: "Closed" }, opening_hours_label: "Shop",
  additional_hours: [{ label: "Kitchen", hours: { monday: "11:00 - 15:00" } }],
  public_holiday_hours: "10:00 - 15:00||Closed",
  special_hours_label: "Festive", special_open_hours: "24 Dec 2026: 08:00 - 12:00|25 - 26 Dec 2026: Closed",
  phone: "015 000 0000", phone_label: "Office", additional_phones: ["082 111 2222"], additional_phone_labels: ["Bookings"],
  whatsapp: "+27 82 000 0000", whatsapp_label: null, additional_whatsapps: [], additional_whatsapp_labels: [],
  website: "https://a.co.za", website_label: "Site", additional_websites: ["https://b.co.za"], additional_website_labels: ["Menu"],
  facebook: "https://facebook.com/a", instagram: null, other_socials: ["https://tiktok.com/@a"], other_socials_labels: ["TikTok"],
};

// What the admin editor's save writes for the same fields (AdminListings.tsx).
const adminSave = (values: ManagedForm) => ({
  long_description: values.long_description || null,
  opening_hours: values.opening_hours,
  opening_hours_label: (values.opening_hours_label || "").trim() || null,
  additional_hours: (() => { const s = cleanHoursSets(values.additional_hours); return s.length ? s : null; })(),
  public_holiday_hours: serializePublicHolidayForSets(values.public_holiday_hours, values.additional_hours) || null,
  ...(() => { const o = serializeSpecialHoursSets(values.special_sets); return { special_hours_label: o.labels || null, special_open_hours: o.hours || null }; })(),
  contact_emails: values.contact_emails, contact_email_labels: values.contact_email_labels,
  phone: values.phone || null, phone_label: values.phone_label.trim() || null,
  additional_phones: sanitizeContactArray(values.additional_phones),
  additional_phone_labels: values.additional_phone_labels.map((s) => (s || "").trim()),
  whatsapp: values.whatsapp || null, whatsapp_label: values.whatsapp_label.trim() || null,
  additional_whatsapps: sanitizeContactArray(values.additional_whatsapps),
  additional_whatsapp_labels: values.additional_whatsapp_labels.map((s) => (s || "").trim()),
  website: values.website || null, website_label: values.website_label.trim() || null,
  additional_websites: sanitizeContactArray(values.additional_websites),
  additional_website_labels: values.additional_website_labels.map((s) => (s || "").trim()),
  facebook: values.facebook || null, instagram: values.instagram || null,
  other_socials: values.other_socials.map((s) => s.trim()).filter(Boolean),
  other_socials_labels: values.other_socials.map((_, i) => (values.other_socials_labels[i] || "").trim()).filter((_, i) => values.other_socials[i].trim()),
});

describe("portal save shape", () => {
  it("matches what the admin editor saves for the same listing", () => {
    const form = formFromListing(listing);
    const portal = buildManagedPayload(form);
    expect(portal).toEqual(adminSave(form));
  });

  it("round-trips special hours and extra schedules unchanged", () => {
    const p = buildManagedPayload(formFromListing(listing));
    expect(p.special_open_hours).toBe(listing.special_open_hours);
    expect(p.special_hours_label).toBe("Festive");
    expect(p.additional_hours).toEqual([{ label: "Kitchen", hours: { monday: "11:00 - 15:00" } }]);
  });

  it("round-trips public holiday hours, sends only that field when it changes, and clears to null", () => {
    const form = formFromListing(listing);
    expect(form.public_holiday_hours).toEqual(["10:00 - 15:00", "Closed"]);
    expect(buildManagedPayload(form).public_holiday_hours).toBe(listing.public_holiday_hours);
    expect(changedFields(form, form)).toEqual({});
    const changed = changedFields(form, { ...form, public_holiday_hours: ["Normal Hours", "Closed"] });
    expect(changed).toEqual({ public_holiday_hours: "Normal Hours||Closed" });
    expect(validateChanges(changed)).toEqual([]);
    expect(changedFields(form, { ...form, public_holiday_hours: ["", ""] })).toEqual({ public_holiday_hours: null });
    expect(formFromListing({ ...listing, public_holiday_hours: null }).public_holiday_hours).toEqual(["", ""]);
    expect(buildManagedPayload(formFromListing({ ...listing, public_holiday_hours: null })).public_holiday_hours).toBeNull();
    expect(validateChanges({ public_holiday_hours: "whenever" })).toEqual(["Public holiday hours could not be read"]);
  });

  it("drops a blank extra value together with its label", () => {
    const form = { ...formFromListing(listing), additional_phones: ["", "083"], additional_phone_labels: ["Old", "New"] };
    const p = buildManagedPayload(form);
    expect(p.additional_phones).toEqual(["083"]);
    expect(p.additional_phone_labels).toEqual(["New"]);
  });
});

describe("labels line up on load", () => {
  it("pads and trims labels to the values", () => {
    expect(alignLabels(["a", "b"], ["x"])).toEqual(["x", ""]);
    expect(alignLabels(["a"], ["x", "y", "z"])).toEqual(["x"]);
    const f = formFromListing({ ...listing, additional_websites: ["https://b"], additional_website_labels: [] });
    expect(f.additional_website_labels).toEqual([""]);
  });
});

describe("changedFields", () => {
  it("is empty when nothing changed", () => {
    const f = formFromListing(listing);
    expect(changedFields(f, f)).toEqual({});
  });
  it("sends only the changed key", () => {
    const f = formFromListing(listing);
    expect(Object.keys(changedFields(f, { ...f, long_description: "New" }))).toEqual(["long_description"]);
  });
  it("sends both halves of a label pair when either changes", () => {
    const f = formFromListing(listing);
    const c = changedFields(f, { ...f, additional_phone_labels: ["Reservations"] });
    expect(c).toEqual({ additional_phones: ["082 111 2222"], additional_phone_labels: ["Reservations"] });
  });
});

describe("validateChanges (same rules as the server)", () => {
  it("accepts http and https links and empties", () => {
    expect(validateChanges({ website: "https://x.co", facebook: "http://f.com/a", instagram: null, other_socials: [], other_socials_labels: [] })).toEqual([]);
  });
  it("rejects links without http(s), with spaces, or javascript:", () => {
    expect(validateChanges({ website: "www.x.co" })).toHaveLength(1);
    expect(validateChanges({ facebook: "https://f.com/a b" })).toHaveLength(1);
    expect(validateChanges({ additional_websites: ["javascript:alert(1)"], additional_website_labels: [""] })).toHaveLength(1);
  });
  it("allows only digits, spaces, + ( ) - in numbers", () => {
    expect(validateChanges({ phone: "+27 (15) 000-0000" })).toEqual([]);
    expect(validateChanges({ whatsapp: "082 ext 5" })).toHaveLength(1);
    expect(validateChanges({ additional_phones: ["082/111"], additional_phone_labels: [""] })).toHaveLength(1);
  });
  it("caps long description at 4000", () => {
    expect(validateChanges({ long_description: "a".repeat(4001) })).toHaveLength(1);
  });
  it("requires both halves of a pair with the same length, only when sent", () => {
    expect(validateChanges({ additional_phones: ["1"] })).toHaveLength(1);
    expect(validateChanges({ additional_phones: ["1"], additional_phone_labels: [] })).toHaveLength(1);
    expect(validateChanges({ additional_phones: ["1"], additional_phone_labels: ["a"] })).toEqual([]);
    expect(validateChanges({ long_description: "ok" })).toEqual([]);
  });
  it("treats a null list as empty", () => {
    expect(validateChanges({ other_socials: null, other_socials_labels: null })).toEqual([]);
  });
  it("ignores bad stored values on fields not being saved", () => {
    const f = formFromListing({ ...listing, website: "www.bad", additional_phones: ["x/y"], additional_phone_labels: [] });
    expect(validateChanges(changedFields(f, { ...f, long_description: "New" }))).toEqual([]);
  });
});

describe("approval requests", () => {
  it("keeps company contact emails separate from the admin email", () => {
    const original = { ...listing, email: "admin@example.com", additional_emails: ["owner@example.com"], contact_emails: ["bookings@example.com"], contact_email_labels: ["Bookings"] };
    const f = formFromListing(original);
    expect(changedFields(f, { ...f, contact_emails: ["sales@example.com"] })).toEqual({ contact_emails: ["sales@example.com"], contact_email_labels: ["Bookings"] });
    expect(detailsFromListing(original).email).toBe("admin@example.com");
    expect(detailsFromListing(original).additional_emails).toEqual(["owner@example.com"]);
    expect(buildManagedPayload(f)).not.toHaveProperty("email");
    expect(buildManagedPayload(f)).not.toHaveProperty("additional_emails");
  });
  it("requires a valid contact email and a paired label slot", () => {
    expect(validateChanges({ contact_emails: ["bookings@example.com"], contact_email_labels: ["Bookings"] })).toEqual([]);
    expect(validateChanges({ contact_emails: ["not-an-email"], contact_email_labels: [""] })).toHaveLength(1);
    expect(validateChanges({ contact_emails: ["bookings@example.com"] })).toHaveLength(1);
  });
  it("only includes changed approval fields, emails with their labels", () => {
    const d = detailsFromListing({ title: "A", email: "a@a.co", additional_emails: ["b@a.co"], additional_email_labels: ["Bookings"], location: "Town" });
    expect(detailsRequest(d, d)).toEqual({});
    expect(detailsRequest(d, { ...d, title: "B" })).toEqual({ title: "B" });
    expect(detailsRequest(d, { ...d, additional_email_labels: ["Sales"] })).toEqual({ additional_emails: ["b@a.co"], additional_email_labels: ["Sales"] });
  });
});

describe("master sheet import skips claimed listings", () => {
  it("splits out rows for claimed listings", () => {
    const rows = [{ id: "a" }, { id: "b" }, { id: null }];
    const { keep, skipped } = splitClaimed(rows, (r) => r.id, new Set(["b"]));
    expect(keep.map((r) => r.id)).toEqual(["a", null]);
    expect(skipped.map((r) => r.id)).toEqual(["b"]);
  });
  it("reports the names", () => {
    expect(skippedClaimedMessage(["Robyns Trading"])).toBe("Skipped 1 claimed listing: Robyns Trading");
    expect(skippedClaimedMessage(["A", "B"])).toBe("Skipped 2 claimed listings: A, B");
  });
});
