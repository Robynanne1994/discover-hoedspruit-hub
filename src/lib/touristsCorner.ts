// Everything the Tourists Corner page shows that isn't a picture: titles,
// pills, links, phone rows and the image slot each card reads. The page and the
// admin image screen both walk these lists, so a new card gets its slot for free.

export const TOURISTS_CORNER_PATH = "/tourists-corner";
export const TOURISTS_CORNER_SECTION = "tourists-corner";
export const TOURISTS_CORNER_QUERY_KEY = ["site-content", TOURISTS_CORNER_SECTION];

/** Slot key → image URL, saved by the admin screen. */
export type TouristsCornerImages = Record<string, string>;

export const TOURISTS_INTRO =
  "Everything you need for your stay, from getting here to what to tip your ranger.";

export const TOURISTS_HERO = {
  slot: "hero",
  pill: "Start here",
  title: "Our Top 10 For First-Timers",
  meta: "Picked by locals",
  href: TOURISTS_CORNER_PATH,
};

export type TouristTileIcon = "Car" | "Map" | "Wallet" | "HeartPulse" | "Sun" | "Smartphone" | "Bus" | "MessageCircle";

export const TOURISTS_TILES: { label: string; icon: TouristTileIcon; href: string }[] = [
  { label: "Getting Here", icon: "Car", href: `${TOURISTS_CORNER_PATH}/getting-here` },
  { label: "Kruger Gates", icon: "Map", href: TOURISTS_CORNER_PATH },
  { label: "Money & Tips", icon: "Wallet", href: `${TOURISTS_CORNER_PATH}/money-tips` },
  { label: "Health & Safety", icon: "HeartPulse", href: `${TOURISTS_CORNER_PATH}/health-safety` },
  { label: "Weather", icon: "Sun", href: `${TOURISTS_CORNER_PATH}/weather` },
  { label: "SIMs & Data", icon: "Smartphone", href: `${TOURISTS_CORNER_PATH}/sim-data` },
  { label: "Getting Around", icon: "Bus", href: `${TOURISTS_CORNER_PATH}/getting-around` },
  { label: "Local Lingo", icon: "MessageCircle", href: `${TOURISTS_CORNER_PATH}/local-lingo` },
];

export type TouristCard = { slot: string; pill?: string; title: string; meta?: string; href: string };

export const PLAN_YOUR_STAY: TouristCard[] = [
  { slot: "plan-day", pill: "1 day", title: "A Day In Hoedspruit", meta: "Breakfast to sundowners", href: TOURISTS_CORNER_PATH },
  { slot: "plan-rainy", pill: "Indoors", title: "Rainy Day Plan", meta: "Long lunches, shops", href: TOURISTS_CORNER_PATH },
  { slot: "plan-kids", pill: "Family", title: "With Kids", meta: "Animals, play, easy eats", href: TOURISTS_CORNER_PATH },
  { slot: "plan-flight", pill: "Few hours", title: "Before Your Flight", meta: "Close to the airport", href: TOURISTS_CORNER_PATH },
];

// A trip with no drive time yet simply has no second line.
export const DAY_TRIPS: TouristCard[] = [
  { slot: "trip-blyde", title: "Blyde River Canyon", href: TOURISTS_CORNER_PATH },
  { slot: "trip-panorama", title: "Panorama Route", meta: "Full day out", href: TOURISTS_CORNER_PATH },
  { slot: "trip-kruger", title: "Kruger Self-Drive", href: TOURISTS_CORNER_PATH },
];

/** `number` is what the row shows; a row without one is plain text, not a link. */
export const TOURISTS_NUMBERS: { label: string; number?: string }[] = [
  { label: "Emergency from a mobile", number: "112" },
  { label: "Police", number: "10111" },
  // Hoedspruit Private Hospital's ER Direct line, as saved on its listing.
  { label: "Nearest hospital", number: "010 300 0280" },
];

/** The dialler link for a row, or null when there is nothing to dial. */
export const dialHref = (number?: string | null): string | null => {
  const digits = (number ?? "").replace(/[^\d+]/g, "");
  return digits ? `tel:${digits}` : null;
};

/** Where "See All Words" goes. */
export const TOURISTS_LINGO_HREF = `${TOURISTS_CORNER_PATH}/local-lingo`;

export const TOURISTS_LINGO: { word: string; meaning: string }[] = [
  { word: "Robot", meaning: "traffic light" },
  { word: "Now-now", meaning: "soon, more or less" },
  { word: "Braai", meaning: "a barbecue, but better" },
];

/** Every card that takes a picture, in page order, for the admin screen. */
export const TOURISTS_IMAGE_SLOTS: { slot: string; label: string; group: string }[] = [
  { slot: TOURISTS_HERO.slot, label: TOURISTS_HERO.title, group: "Hero Card" },
  ...PLAN_YOUR_STAY.map((c) => ({ slot: c.slot, label: c.title, group: "Plan Your Stay" })),
  ...DAY_TRIPS.map((c) => ({ slot: c.slot, label: c.title, group: "Day Trips" })),
];

/** Saved content → a clean slot map; anything that isn't a URL string is dropped. */
export const readTouristsImages = (content: unknown): TouristsCornerImages => {
  if (!content || typeof content !== "object" || Array.isArray(content)) return {};
  const out: TouristsCornerImages = {};
  for (const [k, v] of Object.entries(content as Record<string, unknown>)) {
    if (typeof v === "string" && v.trim()) out[k] = v.trim();
  }
  return out;
};
