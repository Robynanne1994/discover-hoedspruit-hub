import { formatClock } from "./clockTime";
// The listing page's info card (hours, rating, location) between the title
// and the tabs. Everything that decides what a row says lives here so the card
// itself only draws, and the rules can be tested without a page.

export type InfoStatus =
  | { state: "open"; closes?: string; alwaysOpen?: boolean; minutesLeft?: number }
  | { state: "closed"; opensAt?: string; opensDay?: string; minutesLeft?: number }
  | { state: "appointment" }
  | { state: "temporarily_closed" };

export type InfoTone = "open" | "soon" | "closed" | "muted" | "holiday";

export type InfoTarget =
  | { kind: "tab"; tab: "hours" | "location" }
  | { kind: "link"; href: string; external: boolean };

export type InfoRow = {
  key: "hours" | "rating" | "location";
  tone?: InfoTone;
  title: string;
  subtitle?: string;
  action?: string;
  target: InfoTarget | null;
};

/** "Soon" is the hour before a listing opens or closes. */
export const SOON_MINUTES = 60;

const ALWAYS_OPEN = /always\s*open|24\s*\/?\s*7|24\s*hours?/i;
const RANGE = /(\d{1,2}[:.]?\d{0,2})\s*[-–]\s*(\d{1,2}[:.]?\d{0,2})/;
const clock = (s: string) => {
  const t = s.replace(".", ":");
  return t.includes(":") ? t : `${t}:00`;
};

/** What a weekday's ordinary hours say on a public holiday. */
export function usualHoursLine(todayHours: string | null | undefined): string {
  const v = (todayHours || "").trim();
  if (!v || /^closed$/i.test(v) || /temporarily\s*closed/i.test(v)) return "Usually Closed";
  if (/\bby\s+appointment\b/i.test(v)) return "Usually By Appointment";
  if (ALWAYS_OPEN.test(v)) return "Usually Open All Day";
  const m = v.match(RANGE);
  return m ? `Usually Open Till ${clock(m[2])}` : "Usually Open";
}

export function hoursRow(input: {
  status: InfoStatus | null;
  /** Only passed when the listing keeps more than one set of hours. */
  scheduleLabel?: string | null;
  holidayName?: string | null;
  /** The listing has special-date hours covering today, so the holiday is settled. */
  holidayHoursConfirmed?: boolean;
  /** The listing's own public holiday hours apply today, so the status is real and the holiday name leads the line under it. */
  holidayHoursSet?: boolean;
  /** Today's ordinary hours text, for the holiday subtitle. */
  usualToday?: string | null;
  whatsappHref?: string | null;
  callHref?: string | null;
}): InfoRow | null {
  const { status } = input;
  if (!status) return null;
  const toHours: InfoTarget = { kind: "tab", tab: "hours" };

  const holidayLead = input.holidayName && input.holidayHoursSet && !input.holidayHoursConfirmed ? input.holidayName : null;
  if (input.holidayName && !holidayLead && !input.holidayHoursConfirmed && status.state !== "temporarily_closed") {
    const ask: InfoTarget | null = input.whatsappHref
      ? { kind: "link", href: input.whatsappHref, external: true }
      : input.callHref
        ? { kind: "link", href: input.callHref, external: false }
        : null;
    return {
      key: "hours",
      tone: "holiday",
      title: "Hours Might Differ Today",
      subtitle: `${input.holidayName} · ${usualHoursLine(input.usualToday)}`,
      action: ask ? "Ask" : "Hours",
      target: ask ?? toHours,
    };
  }

  const named = (line?: string) => {
    const label = (input.scheduleLabel || "").trim();
    return [holidayLead, label, line].filter(Boolean).join(" · ") || undefined;
  };
  const base = { key: "hours" as const, action: "Hours", target: toHours };

  if (status.state === "appointment") return { ...base, tone: "muted", title: "By Appointment", subtitle: named() };
  if (status.state === "temporarily_closed") return { ...base, tone: "closed", title: "Temporarily Closed", subtitle: named() };
  if (status.state === "open") {
    if (status.alwaysOpen) return { ...base, tone: "open", title: "Open Now", subtitle: named("Never Closes") };
    const soon = status.minutesLeft != null && status.minutesLeft <= SOON_MINUTES;
    return {
      ...base,
      tone: soon ? "soon" : "open",
      title: soon ? "Closes Soon" : "Open Now",
      subtitle: named(status.closes ? `Closes at ${formatClock(status.closes)}` : undefined),
    };
  }
  const soon = status.minutesLeft != null && status.minutesLeft <= SOON_MINUTES;
  // Lines under a title are sentences: "tomorrow" is lower case, weekdays keep their capital.
  const day = status.opensDay && status.opensDay !== "Today" ? ` ${status.opensDay === "Tomorrow" ? "tomorrow" : status.opensDay}` : "";
  return {
    ...base,
    tone: "closed",
    title: soon ? "Opens Soon" : "Closed Now",
    subtitle: named(status.opensAt ? `Opens at ${formatClock(status.opensAt)}${day}` : undefined),
  };
}

export function ratingRow(input: {
  rating: number | string | null | undefined;
  reviewsCount?: number | string | null;
  reviewsUrl?: string | null;
}): InfoRow | null {
  if (input.rating == null || input.rating === "") return null;
  const rating = Number(input.rating);
  if (!Number.isFinite(rating)) return null;
  const count = input.reviewsCount == null || input.reviewsCount === "" ? NaN : Number(input.reviewsCount);
  const url = (input.reviewsUrl || "").trim();
  return {
    key: "rating",
    title: `${rating.toFixed(1).replace(/\.0$/, "")} Rating`,
    subtitle: Number.isFinite(count)
      ? `From ${count.toLocaleString("en-US")} Google Review${count === 1 ? "" : "s"}`
      : "Google Reviews",
    action: url ? "Reviews" : undefined,
    target: url ? { kind: "link", href: url, external: true } : null,
  };
}

/** "1.2" from whatever was typed into km_from_town ("1,2km", "1.20 km"). */
export function distanceKm(raw: unknown): string | null {
  if (raw == null || raw === "") return null;
  const n = parseFloat(String(raw).replace(",", ".").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? (Math.round(n * 100) / 100).toString() : null;
}

export function locationRow(input: {
  kmFromTown: unknown;
  address?: string | null;
  /** Whether the page offers a Location tab to open. */
  hasLocationTab: boolean;
}): InfoRow | null {
  const km = distanceKm(input.kmFromTown);
  const address = (input.address || "").trim();
  if (!km && !address) return null;
  return {
    key: "location",
    title: km ? `${km} km from town` : "Location",
    subtitle: address || undefined,
    action: input.hasLocationTab ? "Map" : undefined,
    target: input.hasLocationTab ? { kind: "tab", tab: "location" } : null,
  };
}
