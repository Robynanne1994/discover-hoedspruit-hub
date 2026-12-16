// Wording and small rules for another person's profile page, kept here so the
// page and its tests agree.

import { getEventLiveStatus } from "./eventLive";
import type { EventScheduleLike } from "./eventSchedule";
import { isVisibleSpecial, specialToday, type SpecialVisibilityFields } from "./specialVisibility";

export type SavesTab = "listings" | "deals" | "events" | "resources";

const SINGULAR: Record<SavesTab, string> = {
  listings: "listing",
  deals: "deal",
  events: "event",
  resources: "resource",
};

/** The person's first name as typed, capitalised; null when they have no name. */
export const firstName = (displayName?: string | null): string | null => {
  const word = (displayName || "").trim().split(/\s+/)[0];
  if (!word) return null;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
};

const article = (tab: SavesTab) => (tab === "events" ? "an" : "a");

/** "follower" for exactly one, "followers" otherwise. */
export const followerLabel = (count: number): string => (count === 1 ? "follower" : "followers");

/** "Robyn's Saves", or just "Saves" for someone with no name. */
export const savesHeading = (name: string | null): string => (name ? `${name}'s Saves` : "Saves");

/** "5 saved listings", "1 saved deal". */
export const savedLine = (count: number, tab: SavesTab): string =>
  `${count.toLocaleString("en-US")} Saved ${count === 1 ? SINGULAR[tab] : tab}`.replace(/\b\w/g, (letter) => letter.toUpperCase());

/** Public saved events stay listed while upcoming or happening, including undated recurring events. */
export const upcomingSavedEvents = <T extends EventScheduleLike>(events: readonly T[] | null | undefined, now = new Date()): T[] =>
  (events ?? []).filter((event) => getEventLiveStatus(event, now) !== "past");

/** Public saved deals use the same inclusive Johannesburg validity window as the Specials page. */
export const activeSavedDeals = <T extends SpecialVisibilityFields>(deals: readonly T[] | null | undefined, today = specialToday()): T[] =>
  (deals ?? []).filter((deal) => isVisibleSpecial(deal, today));

/** Empty-state heading naming the selected Saves tab. */
export const emptySavesHeading = (tab: SavesTab): string =>
  `No ${tab.charAt(0).toUpperCase()}${tab.slice(1)} Saved Yet`;

/** Empty-state sentence under the tab-specific heading. */
export const emptySavesLine = (name: string | null, tab: SavesTab): string =>
  name
    ? `When ${name} saves ${article(tab)} ${SINGULAR[tab]}, it will show up here.`
    : `When they save ${article(tab)} ${SINGULAR[tab]}, it will show up here.`;

/** Short day and date number for an event's date block, from a YYYY-MM-DD value. */
export const eventDateBlock = (iso?: string | null): { day: string; date: string; month: string } | null => {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ""));
  if (!m) return null;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  if (Number.isNaN(d.getTime()) || d.getUTCDate() !== Number(m[3])) return null;
  return {
    day: d.toLocaleDateString("en-GB", { weekday: "short", timeZone: "UTC" }),
    date: String(d.getUTCDate()),
    month: d.toLocaleDateString("en-GB", { month: "short", timeZone: "UTC" }),
  };
};
