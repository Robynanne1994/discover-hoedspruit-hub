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

/** Card status look for portal post cards; one place for the colours. */
export const STATUS_STYLE: Record<string, { bg: string; fg: string; icon: "check" | "clock" | "pencil" | "x" | "undo"; label: string }> = {
  approved: { bg: "#3B6D11", fg: "#3B6D11", icon: "check", label: "Live" },
  pending: { bg: "#FAEEDA", fg: "#854F0B", icon: "clock", label: "Waiting" },
  changes_requested: { bg: "#FAECE7", fg: "#993C1D", icon: "pencil", label: "Needs changes" },
  rejected: { bg: "#FCEBEB", fg: "#A32D2D", icon: "x", label: "Rejected" },
  withdrawn: { bg: "#F1EFE8", fg: "#5F5E5A", icon: "undo", label: "Withdrawn" },
};

const WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const parseYmd = (s?: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? ""); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])) : null; };

/** "Sat 12 Dec", "Sat 19 – Sun 20 Dec", year added when not this year, "No dates" when empty. */
export function postDateLabel(start?: string, end?: string, today: Date = new Date()): string {
  const s = parseYmd(start) ?? parseYmd(end); const e = parseYmd(end);
  if (!s) return "No dates";
  const yr = today.getFullYear();
  const day = (d: Date) => `${WD[d.getUTCDay()]} ${d.getUTCDate()}`;
  const tail = (d: Date) => ` ${MO[d.getUTCMonth()]}${d.getUTCFullYear() !== yr ? ` ${d.getUTCFullYear()}` : ""}`;
  if (!e || e.getTime() === s.getTime()) return day(s) + tail(s);
  const sameMonth = s.getUTCMonth() === e.getUTCMonth() && s.getUTCFullYear() === e.getUTCFullYear();
  const sameYear = s.getUTCFullYear() === e.getUTCFullYear();
  const first = sameMonth ? day(s) : sameYear ? `${day(s)} ${MO[s.getUTCMonth()]}` : day(s) + tail(s);
  return `${first} – ${day(e)}${tail(e)}`;
}

/** Billing tag; rejected and withdrawn posts do not count towards the month. */
export function postBillingTag(status: string, billing: string | null): { text: string; bg: string; fg: string } {
  if (status === "rejected" || status === "withdrawn") return { text: "Not charged", bg: "#F1EFE8", fg: "#5F5E5A" };
  if (billing === "included") return { text: "Included in plan", bg: "#EAF3DE", fg: "#27500A" };
  return { text: "Extra post · R50", bg: "#F5F0E8", fg: "#715A3D" };
}
