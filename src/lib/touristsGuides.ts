// The Tourists Corner guide pages (Getting Here, SIM & Data): every word they
// show, the picture slot each hero reads, and the rules that decide which real
// listings fill their tile rows. Pages only lay this out.

import { TOURISTS_CORNER_PATH } from "./touristsCorner";

export type GuideIcon = "Car" | "Info" | "Signal" | "Wifi" | "Download";

/** A row with no `value` simply shows nothing on the right. */
export type GuideInfoRow = { title: string; meta?: string; value?: string };
export type GuideTip = { lead: string; text: string };
export type GuideNote = { icon: GuideIcon; title: string; text: string };
export type GuideHero = { slot: string; title: string; meta: string };
export type GuideSection = { id: string; pill: string; title: string };

export const GETTING_HERE_PATH = `${TOURISTS_CORNER_PATH}/getting-here`;
export const SIM_DATA_PATH = `${TOURISTS_CORNER_PATH}/sim-data`;

/* ------------------------------ Getting Here ------------------------------ */

export const GETTING_HERE = {
  title: "Getting Here",
  hero: { slot: "getting-here-hero", title: "Fly in, drive in, or get a lift", meta: "Hoedspruit is easy to reach. Here's how." } as GuideHero,
  sections: [
    { id: "by-air", pill: "By Air", title: "By Air" },
    { id: "by-road", pill: "By Road", title: "By Road" },
    { id: "transfers", pill: "Transfers", title: "Transfers" },
    { id: "getting-around", pill: "Getting Around", title: "Getting Around" },
  ] as GuideSection[],
  air: {
    intro: "Hoedspruit has its own airport, Eastgate (HDS), just outside town. It's small, quick and friendly, and the closest airport to the private reserves on Kruger's western edge.",
    rows: [
      { title: "From Johannesburg", meta: "O.R. Tambo (JNB)", value: "About 1 hour" },
      { title: "From Cape Town", meta: "No need to change in Joburg", value: "Direct flights" },
      { title: "Who flies here", meta: "Times change, so check the airline", value: "Airlink and others" },
    ] as GuideInfoRow[],
    note: {
      icon: "Car",
      title: "Car hire at the airport",
      text: "Avis and Europcar have desks at Eastgate, and there are more in town. The airport is small, so book ahead in school holidays.",
    } as GuideNote,
  },
  road: {
    intro: "Driving up from Gauteng is a long but pretty trip, dropping off the escarpment into the lowveld.",
    rows: [
      { title: "From Johannesburg", meta: "About 450 km", value: "5 to 6 hours" },
      { title: "From Pretoria", meta: "About 430 km", value: "About 5 hours" },
      // Robyn will add this drive time.
      { title: "From Nelspruit", meta: "Or Kruger Mpumalanga Airport" },
    ] as GuideInfoRow[],
    tipsLabel: "Before you drive",
    tips: [
      { lead: "Arrive before dark.", text: "Animals, cattle and people walk on the roads at night, and potholes are harder to see." },
      { lead: "Fill up when you can.", text: "There are long stretches with no fuel. Petrol attendants fill up for you, and a small tip is normal." },
      { lead: "Break up the drive.", text: "Dullstroom makes a good stop for lunch, or an overnight if you're not rushing." },
      { lead: "Download maps offline.", text: "Signal drops out in places, especially near the reserves." },
    ] as GuideTip[],
  },
  transfers: {
    intro: "Not driving? Most lodges can arrange a pick-up from the airport. Ask when you book, or use a local shuttle.",
  },
  around: {
    text: "Hoedspruit is spread out and there's very little public transport, so you'll want your own car or a booked lift. Most restaurants and shops are a short drive from each other, and parking is easy.",
    button: "Open In Maps",
    mapsHref: "https://www.google.com/maps/search/?api=1&query=Hoedspruit%2C%20Limpopo%2C%20South%20Africa",
  },
};

/* ------------------------------- SIM & Data ------------------------------- */

export type SimOption = { title: string; badge: string; strong: boolean; text: string };

export const SIM_DATA = {
  title: "SIM & Data",
  hero: { slot: "sim-data-hero", title: "Stay connected in the bush", meta: "eSIM, local SIM or roaming. Here's what works." } as GuideHero,
  sections: [
    { id: "your-options", pill: "Your Options", title: "Your Options" },
    { id: "local-sim", pill: "Local SIM", title: "Getting a Local SIM" },
    { id: "where-to-buy", pill: "Where to Buy", title: "Where to Buy" },
    { id: "signal", pill: "Signal", title: "Signal in The Bush" },
  ] as GuideSection[],
  options: {
    intro: "There are three ways to get online. Pick the one that suits your trip.",
    // `strong` is the one brown badge; the rest are cream.
    cards: [
      { title: "Travel eSIM", badge: "Easiest", strong: true, text: "Buy it online and set it up before you fly. You're online the moment you land, with no queue. Most are data only, so no local number." },
      { title: "Local SIM", badge: "Best value", strong: false, text: "Gives you a South African number for calls, WhatsApp and booking things locally. You'll need to register it in person with your passport." },
      { title: "Roaming", badge: "No effort", strong: false, text: "Keep your own SIM and number. Usually the priciest option, so check your home network's rates before you go." },
    ] as SimOption[],
  },
  localSim: {
    intro: "By law every SIM in South Africa has to be registered. This is called RICA. It's free, but it means a quick visit to a shop.",
    tipsLabel: "What to bring",
    tips: [
      { lead: "Your passport.", text: "The original, not a photo." },
      { lead: "Where you're staying.", text: "Your lodge or booking confirmation with the address on it." },
      { lead: "An unlocked phone.", text: "Check with your home network before you travel." },
    ] as GuideTip[],
    networksLabel: "The networks",
    // Robyn will add the Cell C and Telkom lines.
    networks: [
      { title: "Vodacom", value: "Wide coverage" },
      { title: "MTN", value: "Wide coverage" },
      { title: "Cell C" },
      { title: "Telkom" },
    ] as GuideInfoRow[],
  },
  whereToBuy: {
    intro: "The big airports have network shops in arrivals. In Hoedspruit, try these.",
    note: {
      icon: "Info",
      title: "Topping Up",
      text: "Buy a data bundle rather than paying as you go, it's much cheaper. Airtime and data are sold at most tills in town.",
    } as GuideNote,
  },
  signal: [
    { icon: "Signal", lead: "Town is Fine:", text: "Signal drops in and out on the reserves and inside Kruger." },
    { icon: "Wifi", lead: "Ask your Lodge:", text: "Most have WiFi, but some keep it to the main area on purpose." },
    { icon: "Download", lead: "Download Before you Go:", text: "Offline maps, your bookings and this app's saved places." },
  ] as { icon: GuideIcon; lead: string; text: string }[],
};

/** Each guide page's hero picture slot, for the admin image screen. */
export const GUIDE_IMAGE_SLOTS: { slot: string; label: string; group: string }[] = [
  { slot: GETTING_HERE.hero.slot, label: GETTING_HERE.hero.title, group: "Getting Here" },
  { slot: SIM_DATA.hero.slot, label: SIM_DATA.hero.title, group: "SIM & Data" },
];

/* ------------------------- Which listings fill a row ------------------------- */

export type GuideListingRule = {
  key: string;
  /** Loose database search words; the patterns below have the final say. */
  categoryTerms: string[];
  titleTerms: string[];
  category: RegExp;
  subcategory: RegExp;
  /** Listing names that qualify on their own (network shops), if any. */
  title?: RegExp;
};

export const TRANSFER_LISTINGS: GuideListingRule = {
  key: "transfers",
  categoryTerms: ["transport", "shuttle", "transfer", "car hire"],
  titleTerms: [],
  category: /^transport$|shuttle|transfer|car hire/i,
  subcategory: /^transport$|shuttle|transfer|car hire/i,
};

// Dedicated phone shops only: "Computers, Phones & TV" also holds IT and
// repair businesses that don't sell SIM cards, so it is not matched.
export const SIM_LISTINGS: GuideListingRule = {
  key: "sim",
  categoryTerms: ["cellphone", "cell phone", "cellular", "mobile & electronics"],
  titleTerms: ["vodacom", "mtn", "cell c", "telkom", "cellular", "cellphone"],
  category: /cell ?phones?|cellular|mobile (phones?|& electronics)/i,
  subcategory: /cell ?phones?|cellular|mobile (phones?|& electronics)/i,
  title: /\b(vodacom|mtn|cell ?c|telkom)\b|cellular|cell ?phone/i,
};

export const GUIDE_LISTING_LIMIT = 8;

type Named = { id: string; title: string | null };

export const matchingIds = (rows: Named[] | null | undefined, pattern: RegExp): string[] =>
  (rows ?? []).filter((r) => pattern.test((r.title ?? "").trim())).map((r) => r.id);

/** View All: the first category the rule names, otherwise the category list. */
export const guideViewAllHref = (rule: GuideListingRule, categories: Named[] | null | undefined): string => {
  const [id] = matchingIds(categories, rule.category);
  return id ? `/category/${id}` : "/categories";
};

type GuideListing = { id: string; title: string; category_id?: string | null; is_active?: boolean | null };

/**
 * The tiles for a row: active listings the rule matches, the closest matches
 * (subcategory or name) ahead of ones that are only in the wider category,
 * then by name, capped at eight.
 */
export const pickGuideListings = <T extends GuideListing>(
  rule: GuideListingRule,
  listings: T[],
  links: { categoryIds: string[]; inCategory: string[]; inSubcategory: string[] },
  limit = GUIDE_LISTING_LIMIT,
): T[] => {
  const cats = new Set(links.categoryIds);
  const inCat = new Set(links.inCategory);
  const inSub = new Set(links.inSubcategory);
  const seen = new Set<string>();
  const ranked: { l: T; rank: number }[] = [];
  for (const l of listings) {
    if (l.is_active === false || seen.has(l.id)) continue;
    const close = inSub.has(l.id) || !!rule.title?.test(l.title ?? "");
    const wide = inCat.has(l.id) || (!!l.category_id && cats.has(l.category_id));
    if (!close && !wide) continue;
    seen.add(l.id);
    ranked.push({ l, rank: close ? 0 : 1 });
  }
  return ranked
    .sort((a, b) => a.rank - b.rank || a.l.title.localeCompare(b.l.title))
    .slice(0, limit)
    .map((r) => r.l);
};
