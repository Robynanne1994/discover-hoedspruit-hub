// Filter tabs and card eyebrow labels for the Notifications page.
export type NotifFilter = "all" | "events" | "specials" | "listings" | "other";

export const NOTIF_FILTERS: { key: NotifFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "events", label: "Events" },
  { key: "specials", label: "Specials" },
  { key: "listings", label: "Listings" },
  { key: "other", label: "Other" },
];

/** Which filter tab a notification belongs to; null means it only shows under All. */
export function notifSection(kind: string): Exclude<NotifFilter, "all"> | null {
  const k = (kind || "").toLowerCase();
  if (k.startsWith("event")) return "events";
  if (k.startsWith("special")) return "specials";
  if (k.startsWith("listing")) return "listings";
  return null;
}

export function matchesNotifFilter(kind: string, filter: NotifFilter): boolean {
  if (filter === "all") return true;
  if (filter === "other") return notifSection(kind) === null;
  return notifSection(kind) === filter;
}

/** Unread notifications per filter tab, so each tab can show its own count. */
export function notifUnreadCounts<T extends { kind: string; is_read: boolean }>(rows: T[]): Record<NotifFilter, number> {
  const counts: Record<NotifFilter, number> = { all: 0, events: 0, specials: 0, listings: 0, other: 0 };
  rows.forEach((row) => {
    if (row.is_read) return;
    counts.all += 1;
    const section = notifSection(row.kind);
    if (section) counts[section] += 1;
    else counts.other += 1;
  });
  return counts;
}

const isGrouped = (title: string) => /&\s*\d+\s+others?\b/i.test(title || "");

/** Grouped alerts read "& 11 others"; the card shows that word capitalised. */
export function capitaliseOthers(title: string): string {
  return (title || "").replace(
    /(&\s*\d+\s+)(others?)/i,
    (_match, lead: string, word: string) => `${lead}${word[0].toUpperCase()}${word.slice(1).toLowerCase()}`,
  );
}

/** Grouped alerts open a page containing only their referenced items. */
export function notifDestination(n: { id: string; kind: string; title: string; link: string | null; ref_ids?: string[] | null }): string | null {
  if (n.kind === "listing_new" && (new Set(n.ref_ids ?? []).size > 1 || isGrouped(n.title))) {
    return `/my-notifications/listings/${n.id}`;
  }
  const many = new Set(n.ref_ids ?? []).size > 1 || isGrouped(n.title);
  if (many && n.kind === "event_new") return `/my-notifications/events/${n.id}`;
  if (many && n.kind === "special_new") return `/my-notifications/specials/${n.id}`;
  return n.link;
}

/** Grouped alerts say what tapping opens, in place of the saved body line. */
export function notifSubtitle(n: { kind: string; title: string; body: string | null; ref_ids?: string[] | null }): string | null {
  const many = new Set(n.ref_ids ?? []).size > 1 || isGrouped(n.title);
  if (!many) return n.body;
  if (n.kind === "listing_new") return "Tap to view all new listings";
  if (n.kind === "special_new") return "Tap to view all new specials";
  if (n.kind === "event_new") return "Tap to view all new events";
  return n.body;
}

/** Small uppercase line above the card title, e.g. "New Listing" or "New Specials". */
export function notifEyebrow(kind: string, title: string): string {
  const k = (kind || "").toLowerCase();
  const many = isGrouped(title);
  if (k === "listing_new") return many ? "New Listings" : "New Listing";
  if (k === "event_new") return many ? "New Events" : "New Event";
  if (k === "special_new") return many ? "New Specials" : "New Special";
  if (k.startsWith("event_reminder")) return "Event Reminder";
  if (k.startsWith("special_reminder")) return "Special Ending";
  if (k === "follow_request") return "Follow Request";
  if (k.includes("follow")) return "Followers";
  if (k === "app_update") return "App Update";
  if (k === "feedback_reply") return "Feedback Reply";
  if (k === "moderation" || k === "content_removed" || k === "report_update") return "Account";
  return "Hello Hoedspruit";
}

/** Initials for the fallback avatar circle: two words give two letters. */
export function notifInitials(title: string): string {
  const words = (title || "").replace(/&\s*\d+\s+others?/i, "").split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w));
  const first = words[0]?.[0] ?? "";
  const grouped = isGrouped(title);
  const second = grouped ? words[1]?.[0] ?? "" : "";
  return (first + second).toUpperCase() || "H";
}

/** Card title without the "New special:" style prefix, which the eyebrow already says. */
export function notifDisplayTitle(title: string): string {
  return capitaliseOthers((title || "").replace(/^\s*new\s+(listings?|events?|specials?)\s*:\s*/i, ""));
}
