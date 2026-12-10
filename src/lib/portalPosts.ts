// Business portal event, special and occasion submissions. Mirrors portal_post_validate on the server.
export type PostKind = "event" | "special" | "occasion";
export type PostForm = {
  title: string; description: string; start_date: string; end_date: string; start_time: string; end_time: string;
  price: string; booking_link: string; contact_phone: string; contact_email: string; location: string;
};
export const EMPTY_POST: PostForm = {
  title: "", description: "", start_date: "", end_date: "", start_time: "", end_time: "",
  price: "", booking_link: "", contact_phone: "", contact_email: "", location: "",
};
export const POST_LIMITS = { title: 120, description: 2000, location: 200, price: 60, booking_link: 500, contact_email: 254, contact_phone: 30, start_time: 10, end_time: 10 } as const;
export const POST_KIND_LABEL: Record<PostKind, string> = { event: "Event", special: "Special", occasion: "Occasion" };
export const POST_STATUS_LABEL: Record<string, string> = {
  pending: "Waiting for Approval", changes_requested: "Changes Requested", approved: "Approved", rejected: "Rejected", withdrawn: "Withdrawn",
};
/** Specials have no times or location. */
export const postFields = (kind: PostKind): (keyof PostForm)[] =>
  kind === "special"
    ? ["title", "description", "start_date", "end_date", "price", "booking_link", "contact_phone", "contact_email"]
    : ["title", "description", "start_date", "end_date", "start_time", "end_time", "price", "booking_link", "contact_phone", "contact_email", "location"];

export function postPayload(kind: PostKind, f: PostForm): Record<string, string> {
  const out: Record<string, string> = {};
  for (const k of postFields(kind)) { const v = f[k].trim(); if (v) out[k] = v; }
  return out;
}

export function validatePost(kind: PostKind, f: PostForm): string[] {
  const p = postPayload(kind, f);
  const errs: string[] = [];
  if (!p.title) errs.push("Title is required.");
  for (const [k, max] of Object.entries(POST_LIMITS)) if ((p[k] ?? "").length > max) errs.push(`Keep this under ${max} characters: ${k.replace("_", " ")}.`);
  if (p.booking_link && !/^https?:\/\//i.test(p.booking_link)) errs.push("Links must start with http:// or https://.");
  if (p.contact_phone && !/^[0-9 +()-]+$/.test(p.contact_phone)) errs.push("Phone numbers may only use digits, spaces, +, ( ) and -.");
  if (p.contact_email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(p.contact_email)) errs.push("Please enter a valid email.");
  if (p.start_date && p.end_date && p.end_date < p.start_date) errs.push("End date cannot be before the start date.");
  return errs;
}

export type Quota = { event_used: number; special_used: number; event_billing: string; special_billing: string; occasion_billing: string };
export const billingFor = (kind: PostKind, q: Quota) =>
  kind === "event" ? q.event_billing : kind === "special" ? q.special_billing : q.occasion_billing;
export const billingLabel = (b: string | null | undefined) => (b === "included" ? "Included in your plan" : "Extra post: R50");
export const usageLine = (q: Quota) => `Used this Month: ${q.event_used} of 1 Events, ${q.special_used} of 1 Specials`;
