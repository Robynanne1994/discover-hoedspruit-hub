// The Tourists Corner guide pages (Getting Here, SIM & Data and the rest): every word they
// show, the picture slot each hero reads, and the rules that decide which real
// listings fill their tile rows. Pages only lay this out.

import { TOURISTS_CORNER_PATH } from "./touristsCorner";

export type GuideIcon = "Car" | "Info" | "Signal" | "Wifi" | "Download" | "Clock" | "Banknote" | "Receipt" | "Sun" | "Stethoscope" | "Thermometer";

/** A row with no `value` simply shows nothing on the right. */
export type GuideInfoRow = { title: string; meta?: string; value?: string };
export type GuideTip = { lead: string; text: string };
export type GuideNote = { icon: GuideIcon; title: string; text: string };
export type GuideHero = { slot: string; title: string; meta: string };
export type GuideSection = { id: string; pill: string; title: string };

export const GETTING_HERE_PATH = `${TOURISTS_CORNER_PATH}/getting-here`;
export const SIM_DATA_PATH = `${TOURISTS_CORNER_PATH}/sim-data`;
export const LOCAL_LINGO_PATH = `${TOURISTS_CORNER_PATH}/local-lingo`;
export const MONEY_TIPS_PATH = `${TOURISTS_CORNER_PATH}/money-tips`;
export const WEATHER_PATH = `${TOURISTS_CORNER_PATH}/weather`;
export const HEALTH_SAFETY_PATH = `${TOURISTS_CORNER_PATH}/health-safety`;
export const MALARIA_PATH = `${TOURISTS_CORNER_PATH}/malaria`;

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
      title: "Car Hire at the Airport",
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
      { lead: "Arrive Before Dark", text: "Animals, cattle and people walk on the roads at night, and potholes are harder to see." },
      { lead: "Fill Up When You Can", text: "There are long stretches with no fuel. Petrol attendants fill up for you, and a small tip is normal." },
      { lead: "Break Up the Drive", text: "Dullstroom makes a good stop for lunch, or an overnight if you're not rushing." },
      { lead: "Download Maps Offline", text: "Signal drops out in places, especially near the reserves." },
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
      { lead: "Your Passport", text: "The original, not a photo." },
      { lead: "Where You're Staying", text: "Your lodge or booking confirmation with the address on it." },
      { lead: "An Unlocked Phone", text: "Check with your home network before you travel." },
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
    { icon: "Signal", lead: "Town is Fine", text: "Signal drops in and out on the reserves and inside Kruger." },
    { icon: "Wifi", lead: "Ask your Lodge", text: "Most have WiFi, but some keep it to the main area on purpose." },
    { icon: "Download", lead: "Download Before you Go", text: "Offline maps, your bookings and this app's saved places." },
  ] as { icon: GuideIcon; lead: string; text: string }[],
};

/* ------------------------------- Local Lingo ------------------------------ */

/** A word with no `example` simply shows no third line. */
export type GuideWord = { word: string; meaning: string; example?: string };

export const LOCAL_LINGO = {
  title: "Local Lingo",
  hero: { slot: "local-lingo-hero", title: "Talk Like a Local", meta: "The words you'll hear in Hoedspruit, and what they mean." } as GuideHero,
  sections: [
    { id: "hoedspruit", pill: "Hoedspruit", title: "Hoedspruit Words" },
    { id: "everyday", pill: "Everyday", title: "Everyday Words" },
    { id: "time", pill: "Time", title: "Time Works Differently" },
    { id: "food-drink", pill: "Food & Drink", title: "Food & Drink" },
    { id: "in-the-bush", pill: "In the Bush", title: "In the Bush" },
  ] as GuideSection[],
  hoedspruit: {
    intro: "A few you'll only hear round here.",
    words: [
      { word: "The Hoed", meaning: "What locals call Hoedspruit.", example: "\"Back in the Hoed for lunch.\"" },
      { word: "Slowveld", meaning: "A joke on \"lowveld\" for the sleepy, hot pace of life. It definitely gets hot." },
      { word: "K2C", meaning: "Short for Kruger to Canyons, the area between Kruger and the Blyde. The land between the two is known as the Kruger to Canyons Biosphere." },
      { word: "The R40", meaning: "The main road through town. Everyone gives directions from it.", example: "\"Just off the R40, past the airport.\"" },
    ] as GuideWord[],
  },
  everyday: {
    intro: "South Africans mix English, Afrikaans and other local languages. Here are the ones you'll hear most.",
    words: [
      { word: "Howzit", meaning: "Hello, how are you?" },
      { word: "Lekker", meaning: "Nice, good or great. Works for almost anything." },
      { word: "Eish", meaning: "Said when something surprises or frustrates you." },
      { word: "Ja (Ya)", meaning: "Yes." },
      { word: "Shame", meaning: "Aw, sweet. Or, I feel for you. Rarely means actual shame." },
      { word: "Sharp (Shap)", meaning: "Okay, cool, or goodbye." },
      { word: "Gees", meaning: "The spirit or energy someone brings to a situation." },
      { word: "Babelaas", meaning: "A hangover." },
      { word: "Robot", meaning: "A traffic light." },
      { word: "Bakkie", meaning: "A pick-up truck." },
    ] as GuideWord[],
  },
  time: {
    intro: "Three different \"nows\", and none of them means soon.",
    rows: [
      { title: "Now", value: "Later, probably" },
      { title: "Now-Now", value: "A bit sooner than now" },
      { title: "Just Now", value: "At some point. Maybe." },
    ] as GuideInfoRow[],
    note: {
      icon: "Clock",
      title: "Slowveld Time",
      text: "It all keeps timing very vague. Build in a bit of extra time and you'll be fine.",
    } as GuideNote,
  },
  food: [
    { word: "Braai", meaning: "A barbecue, though really it's a whole social event." },
    { word: "Biltong", meaning: "Dried, spiced meat, a bit like jerky but made from beef or game." },
    { word: "Boerewors", meaning: "A thick, spiced farm sausage, usually on the braai." },
    { word: "Padkos", meaning: "Snacks for a road trip. Literally \"road food\"." },
    { word: "Rooibos Tea", meaning: "A red bush tea from the Cape, caffeine free." },
    { word: "Dop", meaning: "A drink, usually alcoholic." },
    { word: "Chips", meaning: "Crisps in a packet, like Simba or Lays." },
    { word: "Slap Chips", meaning: "Pronounced 'Slup Chips'. Soft, vinegary hot chips from takeaways, grocery stores or restaurants." },
    { word: "Loop Dop", meaning: "A drink you take with you as you head off. Loop means walk; dop means a drink." },
  ] as GuideWord[],
  bush: [
    { word: "Game Drive", meaning: "The usual South African name for a safari drive." },
    { word: "Sundowners", meaning: "A drink while you watch the sunset." },
    { word: "Boma", meaning: "An outdoor dining area set around a fire." },
    { word: "Koppie", meaning: "A small rocky hill." },
    { word: "Big Five", meaning: "Lion, leopard, elephant, buffalo and rhino." },
    { word: "Ranger / Tracker", meaning: "Your guide drives and talks. The tracker sits up front and finds the animals." },
  ] as GuideWord[],
};

/* ------------------------------ Money & Tips ------------------------------ */

export const MONEY_TIPS = {
  title: "Money & Tips",
  hero: { slot: "money-tips-hero", title: "What to pay, and what to tip", meta: "A quick guide to money in South Africa." } as GuideHero,
  sections: [
    { id: "cash-cards", pill: "Cash & Cards", title: "Cash & Cards" },
    { id: "tipping", pill: "Tipping", title: "Tipping" },
    { id: "on-safari", pill: "On Safari", title: "Tipping On Safari" },
    { id: "atms", pill: "ATMs", title: "ATMs" },
  ] as GuideSection[],
  cash: {
    intro: "South Africa uses the rand (R). Cards and tap to pay work almost everywhere in town, but you'll want some cash too.",
    rows: [
      { title: "Cards", meta: "Visa and Mastercard", value: "Widely accepted" },
      { title: "Tap to pay", meta: "Apple Pay, Google Pay", value: "Most tills" },
      { title: "Cash", meta: "For tips, markets, car guards", value: "Keep some on you" },
      { title: "Notes", meta: "R10, R20, R50, R100, R200", value: "Carry R10s and R20s" },
    ] as GuideInfoRow[],
  },
  tipping: {
    intro: "Tipping is part of life here, and many people rely on it. A rough guide:",
    rows: [
      { title: "Restaurants", meta: "For good service", value: "10 to 15%" },
      { title: "Petrol attendants", meta: "More if they clean the windscreen", value: "R5 to R20" },
      { title: "Car guards", meta: "When you get back to your car", value: "R5 to R20" },
      { title: "Housekeeping", meta: "Per day, left at the end", value: "About R50" },
    ] as GuideInfoRow[],
    notes: [
      { icon: "Banknote", title: "Tip in cash if you can", text: "Tips added on a card often only reach staff at the end of the week or month. Cash goes straight to them." },
      { icon: "Receipt", title: "Check the bill", text: "Some restaurants add a service charge for bigger tables. If it's there, you don't need to add more." },
    ] as GuideNote[],
  },
  safari: {
    intro: "Not compulsory, but if your ranger and tracker did a good job, it's how you say thanks.",
    rows: [
      { title: "Ranger", meta: "Per couple or family, per day", value: "R200 to R300" },
      { title: "Tracker", meta: "Per couple or family, per day", value: "R100 to R200" },
      { title: "Lodge staff", meta: "Usually a shared tip box", value: "Ask at reception" },
    ] as GuideInfoRow[],
    tipsLabel: "Good to know",
    tips: [
      { lead: "Tip at the end.", text: "Give it on your last game drive or when you check out." },
      { lead: "Tip them separately.", text: "Your ranger and tracker each get their own envelope." },
      { lead: "Ask your lodge.", text: "Most have their own guide, especially the high-end ones." },
    ] as GuideTip[],
  },
  atms: {
    intro: "There are ATMs in the main shopping centres in town.",
    tipsLabel: "Stay safe",
    tips: [
      { lead: "Use ATMs inside centres.", text: "And during the day if you can." },
      { lead: "Don't accept help.", text: "If someone offers to help at the machine, cancel and walk away." },
      { lead: "Choose rand.", text: "If the ATM asks, pay in rand, not your home currency. It's usually cheaper." },
    ] as GuideTip[],
  },
};

/* --------------------------------- Weather -------------------------------- */

export type GuideSeason = { name: string; months: string; temperature: string; text: string; badge?: string };

export const WEATHER = {
  title: "Weather",
  hero: { slot: "weather-hero", title: "Hot Summers, Mild Winters", meta: "What the weather's like in the lowveld, season by season." } as GuideHero,
  sections: [
    { id: "seasons", pill: "Seasons", title: "The Seasons" },
    { id: "when-to-visit", pill: "When to Visit", title: "When to Visit" },
    { id: "what-to-pack", pill: "What to Pack", title: "What to Pack" },
    { id: "heat", pill: "Heat", title: "Beating the Heat" },
  ] as GuideSection[],
  seasons: {
    intro: "Hoedspruit is warm most of the year. Summer is hot & wet, winter is dry & sunny.",
    cards: [
      { name: "Summer", months: "December - February", temperature: "About 32°", text: "Hot & humid, with afternoon thunderstorms. Everything turns green & the bush is thick." },
      { name: "Autumn", months: "March - May", temperature: "27 - 31°", text: "Still warm, but the rain eases off & the nights start cooling down." },
      { name: "Winter", months: "June - August", temperature: "About 25°", text: "Dry, sunny days & chilly nights. Early morning game drives are properly cold.", badge: "Best for game viewing" },
      { name: "Spring", months: "September - November", temperature: "29° +", text: "Heats up fast before the first rains. It can get very hot & dry." },
    ] as GuideSeason[],
    note: {
      icon: "Sun",
      title: "Temperatures Are Daytime Highs",
      text: "Nights are much cooler, especially in winter when it can drop to single figures.",
    } as GuideNote,
  },
  visit: [
    { title: "Game Viewing", meta: "Thinner bush, animals at waterholes", value: "Winter" },
    { title: "Green & Lush", meta: "Baby animals, dramatic storms", value: "Summer" },
    { title: "Mild All Round", meta: "Warm days, cool nights", value: "Autumn" },
  ] as GuideInfoRow[],
  pack: [
    { label: "All year", items: ["Sunscreen, a hat & sunglasses", "Insect repellent", "Neutral colours for game drives", "Closed shoes for walks in the bush"] },
    { label: "Winter extras", items: ["A warm jacket & beanie for early drives", "Layers you can take off as the day warms up"] },
    { label: "Summer extras", items: ["Light, loose clothes", "A light rain jacket for afternoon storms"] },
  ] as { label: string; items: string[] }[],
  heat: {
    tips: [
      { lead: "Drink Lots of Water", text: "More than you think, even on a game drive." },
      { lead: "Plan Around Midday", text: "Do the busy stuff early or late. Locals rest in the hottest part of the day." },
      { lead: "Watch the Storms", text: "Summer storms come in fast. Stay off open ground when there's lightning." },
    ] as GuideTip[],
    button: "Today's Forecast",
    forecastHref: "https://www.google.com/search?q=Hoedspruit+weather",
  },
};

/* ----------------------------- Health & Safety ---------------------------- */

/** A row that dials its number when tapped. */
export type GuideCallRow = { title: string; meta?: string; number: string };

// Shared word for word by the Health & Safety and Malaria pages.
const MALARIA_INTRO =
  "Hoedspruit is in a malaria area. The risk is low most of the year, and highest in the hot, wet months from about September to May.";
const MALARIA_DOCTOR_NOTE: GuideNote = {
  icon: "Stethoscope",
  title: "Speak to Your Doctor First",
  text: "Whether you need anti-malaria pills is a call for your doctor or travel clinic. Ask them a few weeks before you travel.",
};

export const HEALTH_SAFETY = {
  title: "Health & Safety",
  hero: { slot: "health-safety-hero", title: "Stay Safe, Stay Well", meta: "The basics for a healthy, worry-free stay." } as GuideHero,
  sections: [
    { id: "emergencies", pill: "Emergencies", title: "Emergencies" },
    { id: "malaria", pill: "Malaria", title: "Malaria" },
    { id: "bush-safety", pill: "Bush Safety", title: "Bush Safety" },
  ] as GuideSection[],
  emergencies: {
    intro: "Save these before you need them. Tap to call.",
    rows: [
      { title: "Emergency From a Mobile", meta: "Any network, any phone", number: "112" },
      { title: "Police", number: "10111" },
      { title: "Ambulance", number: "10177" },
      // The ER Direct line saved on the Hoedspruit Private Hospital listing.
      { title: "Hoedspruit Private Hospital", meta: "ER Direct", number: "010 300 0280" },
    ] as GuideCallRow[],
    listingsLabel: "Pharmacies & doctors",
  },
  malaria: { intro: MALARIA_INTRO, note: MALARIA_DOCTOR_NOTE, button: "Read More About Malaria" },
  bush: [
    { word: "Ticks", meaning: "Check yourself after walks in long grass, especially legs & hairline. Remove them gently with tweezers." },
    { word: "Snakes", meaning: "They'll avoid you if they can. Watch where you step, use a torch at night, & never try to catch or kill one." },
    { word: "Wild Animals", meaning: "Stay in the car in Kruger & on game drives unless your guide says otherwise. Never feed animals." },
    { word: "Monkeys & Baboons", meaning: "Keep food out of sight and doors & windows closed. They're quick and cheeky." },
    { word: "Sun & Heat", meaning: "The sun is strong all year. Drink plenty of water & wear a hat." },
  ] as GuideWord[],
};

/* --------------------------------- Malaria -------------------------------- */

export type GuideProduct = { slot: string; name: string; formats: string; badge: string; whereLabel: string; where: string };

export const MALARIA = {
  title: "Malaria",
  sections: [
    { id: "about", pill: "About", title: "The Basics" },
    { id: "prevention", pill: "Prevention", title: "Prevention" },
    { id: "repellents", pill: "Repellents", title: "Local Repellents" },
    { id: "symptoms", pill: "Symptoms", title: "Symptoms" },
  ] as GuideSection[],
  basics: { intro: MALARIA_INTRO, note: MALARIA_DOCTOR_NOTE },
  prevention: {
    tipsLabel: "Avoid getting bitten",
    tips: [
      { lead: "Cover Up At Dusk", text: "Long sleeves & trousers from sunset, when mosquitoes are out." },
      { lead: "Use Repellent", text: "One with DEET, on any skin that's showing." },
      { lead: "Sleep Under a Net", text: "or in a room with screens or a fan." },
    ] as GuideTip[],
  },
  repellents: {
    intro: "You'll find these in most pharmacies & supermarkets in town.",
    products: [
      { slot: "malaria-peaceful-sleep", name: "Peaceful Sleep", formats: "Spray, lotion or stick", badge: "Contains DEET", whereLabel: "Where to Buy", where: "Pharmacies & supermarkets in town" },
      { slot: "malaria-tabard", name: "Tabard", formats: "Stick or lotion", badge: "Contains DEET", whereLabel: "Where to Buy", where: "Pharmacies & supermarkets in town" },
    ] as GuideProduct[],
    note: {
      icon: "Info",
      title: "Reapply Often",
      text: "Sweat, swimming & showers wash it off. Follow the label, & ask a pharmacist before using it on babies & young children.",
    } as GuideNote,
  },
  symptoms: {
    intro: "Malaria often starts off feeling like flu.",
    signsLabel: "Signs to look out for",
    signs: [
      "Fever, chills & sweats", "Headache, muscle aches & tiredness", "Nausea, vomiting or diarrhoea", "Stomach pain & loss of appetite",
      "A fever that comes & goes", "Yellow skin or eyes", "Confusion or drowsiness. Get help straight away.",
    ],
    timingLabel: "When it can show up",
    timing: [
      { title: "Usually", meta: "After the bite", value: "7 to 30 days" },
      { title: "Sometimes", meta: "Even after you've gone home", value: "Months later" },
    ] as GuideInfoRow[],
    note: {
      icon: "Thermometer",
      title: "Feeling Unwell Later?",
      text: "If you get a fever or flu-like symptoms during or after your trip, see a doctor straight away & tell them you've been in a malaria area.",
    } as GuideNote,
  },
};

/** Each guide page's picture slots (heroes, then the Malaria product photos), for the admin image screen. */
export const GUIDE_IMAGE_SLOTS: { slot: string; label: string; group: string }[] = [
  { slot: GETTING_HERE.hero.slot, label: GETTING_HERE.hero.title, group: "Getting Here" },
  { slot: SIM_DATA.hero.slot, label: SIM_DATA.hero.title, group: "SIM & Data" },
  { slot: LOCAL_LINGO.hero.slot, label: LOCAL_LINGO.hero.title, group: "Local Lingo" },
  { slot: MONEY_TIPS.hero.slot, label: MONEY_TIPS.hero.title, group: "Money & Tips" },
  { slot: WEATHER.hero.slot, label: WEATHER.hero.title, group: "Weather" },
  { slot: HEALTH_SAFETY.hero.slot, label: HEALTH_SAFETY.hero.title, group: "Health & Safety" },
  ...MALARIA.repellents.products.map((p) => ({ slot: p.slot, label: p.name, group: "Malaria" })),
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
  /** A wider category View All may open without its other listings joining the row. */
  viewAll?: RegExp;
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

// Banks only: the wider "Financial & Legal" category also holds lawyers and
// accountants, so it is where View All goes but not a source of tiles.
export const BANK_LISTINGS: GuideListingRule = {
  key: "banks",
  categoryTerms: ["bank", "atm", "financial"],
  titleTerms: ["absa", "fnb", "first national", "standard bank", "nedbank", "capitec"],
  category: /^(banks?|atms?)(\b|$)|\bbanks? (&|and) atms?\b/i,
  subcategory: /\bbanks?\b|\batms?\b/i,
  title: /\b(absa|fnb|first national bank|standard bank|nedbank|capitec|atms?)\b/i,
  viewAll: /\bbanks?\b|\batms?\b|financial/i,
};

// Pharmacies and doctors only: the wider "Health & Medical" category also holds
// dentists, physios and the like, so it is where View All goes, not a source of tiles.
export const MEDICAL_LISTINGS: GuideListingRule = {
  key: "medical",
  categoryTerms: ["pharmac", "chemist", "doctor", "gp", "medical"],
  titleTerms: [],
  category: /^(pharmac(y|ies)|chemists?|doctors?|gps?)(\b|$)/i,
  subcategory: /pharmac|chemist|\bdoctors?\b|\bgps?\b|general practitioner/i,
  viewAll: /health (&|and) medical|^medical$/i,
};

export const GUIDE_LISTING_LIMIT = 8;

type Named = { id: string; title: string | null };

export const matchingIds = (rows: Named[] | null | undefined, pattern: RegExp): string[] =>
  (rows ?? []).filter((r) => pattern.test((r.title ?? "").trim())).map((r) => r.id);

/** View All: the first category the rule names, otherwise the category list. */
export const guideViewAllHref = (rule: GuideListingRule, categories: Named[] | null | undefined): string => {
  const [id] = [...matchingIds(categories, rule.category), ...matchingIds(categories, rule.viewAll ?? rule.category)];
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
