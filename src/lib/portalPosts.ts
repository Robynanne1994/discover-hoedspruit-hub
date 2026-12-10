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

export type Quota = { included_used: number; included_limit: number; next_billing: string; resets_on: string; used_on_title: string | null; used_on_kind: string | null };
export const billingFor = (q: Quota) => q.next_billing;
const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const ymd = (s?: string | null) => { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s ?? ""); return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null; };
/** "1 Jan" from a yyyy-mm-dd date. */
export const shortDate = (s: string) => { const d = ymd(s); return d ? `${d.d} ${MO_SHORT[d.m]}` : ""; };
/** True only for a complete quota row; anything else hides the block and never counts as used. */
export function isQuota(q: unknown): q is Quota {
  const r = q as Quota | null | undefined;
  return !!r && typeof r.included_used === "number" && typeof r.included_limit === "number" && !!ymd(r.resets_on);
}
const resetParts = (q: Quota) => { const d = ymd(q.resets_on)!; return { month: MONTHS_LONG[(d.m + 11) % 12], reset: `${d.d} ${MONTHS_LONG[d.m]}` }; };
export const quotaHeadline = (q: Quota) => {
  const { month } = resetParts(q);
  return q.included_used < q.included_limit ? `1 included post left for ${month}` : `${month}'s included post is used`;
};
export function quotaDetail(q: Quota): string {
  const { reset } = resetParts(q);
  if (q.included_used < q.included_limit) return "Use it on an event, special or occasion. After that, posts are R50 each this month.";
  const tail = `Any more posts this month are R50 each. You get a new included post on ${reset}.`;
  const title = q.used_on_title?.trim();
  const kind = q.used_on_kind && ["event", "special", "occasion"].includes(q.used_on_kind) ? ` (${q.used_on_kind})` : "";
  return title ? `You used it on "${title}"${kind}. ${tail}` : `You've already used it this month. ${tail}`;
}
/** Line above Send; month is the post's billing month (yyyy-mm-dd). */
export function formBillingLine(billing: string | null | undefined, month: string | null | undefined): string {
  if (billing === "included") { const d = ymd(month); return `This uses your included post for ${d ? MONTHS_LONG[d.m] : "this month"}.`; }
  return "This is an extra post: R50.";
}
const MO_SHORT = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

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
/** Full month name of the post's billing month, falling back to the month it was sent. */
export function postBillingMonth(billingMonth?: string | null, createdAt?: string | null): string {
  const d = ymd(billingMonth);
  if (d) return MONTHS_LONG[d.m];
  const c = createdAt ? new Date(createdAt) : null;
  if (c && !isNaN(c.getTime())) return MONTHS_LONG[Number(new Intl.DateTimeFormat("en-ZA", { timeZone: "Africa/Johannesburg", month: "numeric" }).format(c)) - 1];
  return MONTHS_LONG[Number(new Intl.DateTimeFormat("en-ZA", { timeZone: "Africa/Johannesburg", month: "numeric" }).format(new Date())) - 1];
}
export function postBillingTag(status: string, billing: string | null, billingMonth?: string | null, createdAt?: string | null): { text: string; bg: string; fg: string } {
  if (status === "rejected" || status === "withdrawn") return { text: "Not charged", bg: "#F1EFE8", fg: "#5F5E5A" };
  if (billing === "included") return { text: `${postBillingMonth(billingMonth, createdAt)}'s included post`, bg: "#EAF3DE", fg: "#27500A" };
  return { text: "Extra post · R50", bg: "#F5F0E8", fg: "#715A3D" };
}
