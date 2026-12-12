// A tag cell like "Kids & Family|Community|Food & Drink" holds three separate tags.
export const splitNotificationTags = (values: Array<string | null | undefined>): string[] =>
  Array.from(
    new Set(
      values
        .flatMap((v) => (v ?? "").split("|"))
        .map((t) => t.trim())
        .filter((t) => t && t !== "-"),
    ),
  ).sort((a, b) => a.localeCompare(b));

// Event notifications use broader interests rather than every activity tag.
// The event tags themselves remain untouched for event filters and CSV files.
const EVENT_NOTIFICATION_EXCLUSIONS = new Set(
  [
    "Yoga",
    "Running",
    "Cycling",
    "Golf",
    "Hiking",
    "Trail Running",
    "Wine",
    "Live Music",
    "Fashion",
    "Competition",
    "Books",
    "Outdoor",
    "Safety",
    "Theatre",
  ].map((tag) => tag.toLowerCase()),
);

const mergedEventNotificationTag = (tag: string): string => {
  if (/\b(dance|music)\b/i.test(tag)) return "Dance & Music";
  if (/\b(painting|paintings)\b/i.test(tag)) return "Art";
  if (/\b(health|wellness)\b/i.test(tag)) return "Health & Wellness";
  if (/\b(business|networking)\b/i.test(tag)) return "Business & Networking";
  if (/\b(party|parties|festival|festivals)\b/i.test(tag)) return "Parties & Festivals";
  if (/\b(conservation|tourism)\b/i.test(tag)) return "Conservation & Tourism";
  if (/\b(wildlife|nature)\b/i.test(tag)) return "Wildlife & Nature";
  if (tag.toLowerCase() === "retreat") return "Retreats";
  return tag;
};

// Display-only rename: the stored value and the backend matching keep using
// "Art", so existing user selections and painting merges are untouched.
const EVENT_NOTIFICATION_LABELS: Record<string, string> = {
  art: "Arts & Crafts",
};

export const eventNotificationLabel = (tag: string): string =>
  EVENT_NOTIFICATION_LABELS[tag.toLowerCase()] ?? tag;

export const splitEventNotificationTags = (values: Array<string | null | undefined>): string[] =>
  Array.from(
    new Set(
      splitNotificationTags(values)
        .map(mergedEventNotificationTag)
        .filter((tag) => !EVENT_NOTIFICATION_EXCLUSIONS.has(tag.toLowerCase())),
    ),
  ).sort((a, b) => a.localeCompare(b));

// Specials notification options leave out activity-specific tags. The special
// tags themselves stay untouched for the specials filters and CSV files.
const SPECIAL_NOTIFICATION_EXCLUSIONS = new Set(["game drive", "game drives"]);

export const splitSpecialNotificationTags = (values: Array<string | null | undefined>): string[] =>
  splitNotificationTags(values).filter((t) => !SPECIAL_NOTIFICATION_EXCLUSIONS.has(t.toLowerCase()));
