import {
  eventNotificationLabel,
  splitEventNotificationTags,
  splitNotificationTags,
  splitSpecialNotificationTags,
} from "./notificationTags";
// Notification filter catalogues.
//
// These are no longer hand-maintained lists — they are the app's REAL data:
//   * Listings  -> the real listing categories (public.categories)
//   * Events    -> the real event tags in use (events.tag)
//   * Specials  -> the real special tags in use (specials.tag)
//
// The value stored on the user's notification_preferences.*_categories row is:
//   * the category id (uuid, as text) for listing filters, and
//   * the tag string itself for event / special filters.
// A NULL array means "everything is selected" (the parent toggle drives it).

import { supabase } from "@/integrations/supabase/client";

export type NotificationFilterType =
  | "events_new"
  | "listings_new"
  | "listings_updates"
  | "specials_new";

// Where the live options come from.
export type NotificationSource = "category" | "event_tag" | "special_tag";

export interface NotificationOption {
  id: string; // stored value: category id (uuid) OR tag string
  label: string; // what the user sees
}

export const FILTER_TYPE_META: Record<
  NotificationFilterType,
  {
    eyebrow: string;
    title: string;
    source: NotificationSource;
    column:
      | "events_new_categories"
      | "listings_new_categories"
      | "listings_updates_categories"
      | "specials_new_categories";
    itemNoun: { one: string; many: string };
  }
> = {
  events_new: {
    eyebrow: "NEW EVENTS",
    title: "pick your kind of fun.",
    source: "event_tag",
    column: "events_new_categories",
    itemNoun: { one: "Category", many: "Categories" },
  },
  listings_new: {
    eyebrow: "NEW LISTINGS",
    title: "tell us what to send.",
    source: "category",
    column: "listings_new_categories",
    itemNoun: { one: "Category", many: "Categories" },
  },
  listings_updates: {
    eyebrow: "LISTING UPDATES",
    title: "narrow it down.",
    source: "category",
    column: "listings_updates_categories",
    itemNoun: { one: "Category", many: "Categories" },
  },
  specials_new: {
    eyebrow: "NEW SPECIALS",
    title: "pick your kind of deal.",
    source: "special_tag",
    column: "specials_new_categories",
    itemNoun: { one: "Category", many: "Categories" },
  },
};

// Fetch the live options for a given source, straight from the real data.
export const fetchNotificationOptions = async (
  source: NotificationSource,
): Promise<NotificationOption[]> => {
  if (source === "category") {
    const { data } = await supabase
      .from("categories")
      .select("id,title")
      .order("title");
    return (data ?? []).map((c) => ({ id: c.id, label: c.title }));
  }

  if (source === "event_tag") {
    const { data } = await supabase.from("events").select("tag").eq("is_active", true);
    const tags = splitEventNotificationTags((data ?? []).map((e: any) => e.tag));
    return tags.map((t) => ({ id: t, label: eventNotificationLabel(t) }));
  }

  // special_tag
  const { data } = await supabase.from("specials").select("tag,tags").eq("is_active", true);
  const tags = splitSpecialNotificationTags(
    (data ?? []).flatMap((s: any) => [s.tag, ...((s.tags as string[] | null) ?? [])]),
  );
  return tags.map((t) => ({ id: t, label: t }));
};
