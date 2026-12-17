// The Tourists Corner guide pages (Getting Here, SIMs & Data and the rest): every word they
// show, the picture slot each hero reads, and the rules that decide which real
// listings fill their tile rows. Pages only lay this out.

import { TOURISTS_CORNER_PATH } from "./touristsCorner";
import peacefulSleepImage from "@/assets/peaceful-sleep.png.asset.json";
import tabardImage from "@/assets/tabard.png.asset.json";
import airlinkLogo from "@/assets/airlink-logo.png.asset.json";
import flysafairLogo from "@/assets/flysafair-logo.png.asset.json";
import cemairLogo from "@/assets/cemair-logo.png.asset.json";
import fedairLogo from "@/assets/fedair-logo.png.asset.json";
import moneyTipsImage from "@/assets/money-tips-bill-folder.png.asset.json";
import localLingoImage from "@/assets/local-lingo-cafe.png.asset.json";
import healthSafetyImage from "@/assets/health-safety-first-aid.png.asset.json";
import simDataImage from "@/assets/sim-data-veranda.png.asset.json";
import weatherImage from "@/assets/weather-lowveld-stormlight.png.asset.json";
import gettingHereImage from "@/assets/getting-here-road-jet.png.asset.json";
import gettingAroundImage from "@/assets/getting-around-shuttle.png.asset.json";

export type GuideIcon = "Car" | "Calendar" | "MapPin" | "Info" | "Signal" | "Wifi" | "Download" | "Clock" | "Banknote" | "Receipt" | "Sun" | "Stethoscope" | "Thermometer";

/** A row with no `value` simply shows nothing on the right; a row with `to` opens that page when tapped. */
export type GuideInfoRow = { title: string; meta?: string; value?: string; to?: string };
/** The brown tappable card that opens another guide page. */
export type GuideLink = { title: string; meta: string; to: string };
export type GuideTip = { lead: string; text: string };
export type GuideNote = { icon: GuideIcon; title: string; text: string };
export type GuideHero = { slot: string; title: string; meta: string; image?: string };
export type GuideSection = { id: string; pill: string; title: string };

export const GETTING_HERE_PATH = `${TOURISTS_CORNER_PATH}/getting-here`;
export const SIM_DATA_PATH = `${TOURISTS_CORNER_PATH}/sim-data`;
export const LOCAL_LINGO_PATH = `${TOURISTS_CORNER_PATH}/local-lingo`;
export const MONEY_TIPS_PATH = `${TOURISTS_CORNER_PATH}/money-tips`;
export const WEATHER_PATH = `${TOURISTS_CORNER_PATH}/weather`;
export const HEALTH_SAFETY_PATH = `${TOURISTS_CORNER_PATH}/health-safety`;
export const MALARIA_PATH = `${TOURISTS_CORNER_PATH}/malaria`;
export const GETTING_AROUND_PATH = `${TOURISTS_CORNER_PATH}/getting-around`;
export const WHO_FLIES_HERE_PATH = `${TOURISTS_CORNER_PATH}/who-flies-here`;

const MAPS_HREF = "https://www.google.com/maps/search/?api=1&query=Hoedspruit%2C%20Limpopo%2C%20South%20Africa";
const AROUND_BUTTON = "Getting Around Once You're Here";

/* ------------------------------ Getting Here ------------------------------ */

// Arriving only: what happens once you're here lives on Getting Around.
export const GETTING_HERE = {
  title: "Getting Here",
  hero: { slot: "getting-here-hero", title: "Fly-In or Drive-In", meta: "Hoedspruit is easy to reach. Here's how.", image: gettingHereImage.url } as GuideHero,
  sections: [
    { id: "by-air", pill: "By Air", title: "By Air" },
    { id: "by-road", pill: "By Road", title: "By Road" },
  ] as GuideSection[],
  air: {
    // The middle part is the one bold word.
    intro: ["Hoedspruit has its own airport, ", "Eastgate", " (HDS), just outside town. It's small, quick and friendly, and the closest airport to the private reserves on Kruger's western edge."] as [string, string, string],
    rowsLabel: "Direct Flights",
    rows: [
      { title: "From Johannesburg", meta: "O.R. Tambo International Airport (JNB)", value: "1 Hour" },
      { title: "From Cape Town", meta: "Cape Town International Airport (CPT)", value: "2.5 Hours" },
      { title: "From George", meta: "George Airport (GRJ)", value: "2.5 Hours" },
    ] as GuideInfoRow[],
    link: { title: "Who Flies Here", meta: "Airlines, flight days & lodge flights", to: WHO_FLIES_HERE_PATH } as GuideLink,
    note: {
      icon: "Car",
      title: "Car Hire at the Airport",
      text: "Avis, Budget & First Car Rental have desks at Eastgate Airport. Europcar, Tempest & Sixt bring the car to you or meet you there. The airport is small, so book ahead in school holidays.",
    } as GuideNote,
  },
  road: {
    intro: "Driving up from Gauteng is a long but pretty trip, dropping off the escarpment into the lowveld.",
    rows: [
      { title: "From Johannesburg", meta: "About 450km", value: "± 6 Hours" },
      { title: "From Pretoria", meta: "About 430km", value: "± 5 Hours" },
      { title: "From Nelspruit", meta: "About 160km", value: "± 3 Hours" },
      { title: "From Polokwane", meta: "About 200km", value: "± 3 Hours" },
      { title: "From Durban", meta: "About 830km", value: "± 11 Hours" },
      { title: "From Bloemfontein", meta: "About 850km", value: "± 10 Hours" },
      { title: "From Cape Town", meta: "About 1850km", value: "± 22 Hours" },
    ] as GuideInfoRow[],
    tipsLabel: "Before you drive",
    tips: [
      { lead: "Try Arrive Before Dark", text: "Animals, cattle and people walk on the roads at night, and potholes are harder to see." },
      { lead: "Fill Up When You Can", text: "There are long stretches with no fuel. Petrol attendants fill up for you, and a small tip is normal." },
      { lead: "Break the Drive Up", text: "Dullstroom makes a good stop for lunch, or an overnight if you're not rushing." },
      { lead: "Download Maps Offline", text: "Signal drops out in places, especially near the reserves." },
    ] as GuideTip[],
    button: AROUND_BUTTON,
  },
};

/* ----------------------------- Getting Around ----------------------------- */

/** `match` finds the company's own listing by the start of its name, when it has one. */
export type CarHireRow = GuideInfoRow & { match: RegExp };

export const GETTING_AROUND = {
  title: "Getting Around",
  hero: { slot: "getting-around-hero", title: "Getting Around", meta: "Shuttles, car hire & getting from A to B once you're here.", image: gettingAroundImage.url } as GuideHero,
  sections: [
    { id: "shuttles", pill: "Shuttles", title: "Shuttles & Transfers" },
    { id: "car-hire", pill: "Car Hire", title: "Car Hire" },
    { id: "taxis", pill: "Taxis & Drivers", title: "Taxis & Drivers" },
    { id: "driving", pill: "Driving", title: "Driving Around" },
  ] as GuideSection[],
  shuttles: {
    intro: "Most lodges can arrange a pick-up from the airport. Ask when you book, or use a local shuttle.",
    note: {
      icon: "Calendar",
      title: "Book Ahead",
      text: "Shuttles get busy in school holidays & over long weekends. Book your airport pick-up before you travel.",
    } as GuideNote,
  },
  carHire: {
    intro: "Three companies have desks at Eastgate Airport. Others bring the car to the airport or meet you there.",
    desksLabel: "Desks at the airport",
    desks: [
      { title: "Avis", meta: "Rental Desk at Eastgate", value: "At the Airport", match: /^avis\b/i },
      { title: "Budget", meta: "Rental Counter in the Terminal", value: "At the Airport", match: /^budget\b/i },
      { title: "First Car Rental", meta: "Desk in the Reservations Centre", value: "At the Airport", match: /^first car\b/i },
    ] as CarHireRow[],
    deliveredLabel: "Delivered to you",
    delivered: [
      { title: "Europcar", meta: "Delivery & Collection", value: "Airport Drop-Off", match: /^europcar\b/i },
      { title: "Tempest", meta: "Delivery & Collection", value: "Airport Drop-Off", match: /^tempest\b/i },
      { title: "Sixt", meta: "Meets you, then shuttles you to town", value: "Meet & Greet", match: /^sixt\b/i },
    ] as CarHireRow[],
    note: {
      icon: "Car",
      title: "Pick the Right Car",
      text: "A normal car is fine for town & tarred roads. If you're heading onto gravel roads or reserves, ask about something with more clearance.",
    } as GuideNote,
  },
  taxis: {
    intro: "Don't count on ride-hailing apps out here. Book a private driver or shuttle ahead, especially at night.",
  },
  driving: {
    intro: "Hoedspruit is spread out & there's very little public transport, so you'll want your own car or a booked lift.",
    tips: [
      { lead: "Use the R40 Road", text: "It's the main road through town, & everyone gives directions from it." },
      { lead: "Watch for Animals", text: "Antelope, warthogs & cattle cross the roads, especially at dawn & dusk." },
      { lead: "Avoid Driving at Night", text: "It's harder to see animals, people & potholes." },
      { lead: "Fill Up in Town", text: "Before heading out to the reserves or on a day trip." },
    ] as GuideTip[],
    note: {
      icon: "MapPin",
      title: "Parking is Easy",
      text: "Most restaurants & shops are a short drive from each other, with plenty of parking.",
    } as GuideNote,
    button: "Open in Maps",
    mapsHref: MAPS_HREF,
  },
};

/** A car hire row opens the company's listing when the app has one (first by name), otherwise it stays plain. */
export const linkCarHireRows = (rows: CarHireRow[], listings: { id: string; title: string }[] | null | undefined): GuideInfoRow[] =>
  rows.map(({ match, ...row }) => {
    const hit = [...(listings ?? [])].sort((a, b) => a.title.localeCompare(b.title)).find((l) => match.test((l.title ?? "").trim()));
    return hit ? { ...row, to: `/listing/${hit.id}` } : row;
  });

/* ----------------------------- Who Flies Here ----------------------------- */

export type GuideAirline = { slot: string; name: string; rows: GuideInfoRow[]; text: string; site: string; href: string; image?: string };

export const WHO_FLIES_HERE = {
  title: "Who Flies Here",
  sections: [
    { id: "airlines", pill: "Airlines", title: "Airlines" },
    { id: "lodge-flights", pill: "Lodge Flights", title: "Lodge Flights" },
    { id: "tips", pill: "Tips", title: "Before You Fly" },
  ] as GuideSection[],
  airlines: {
    intro: "Three airlines fly straight into Eastgate. Times & days change, so check the airline before you book.",
    cards: [
      {
        slot: "logo-airlink", name: "Airlink", image: airlinkLogo.url,
        rows: [
          { title: "From Johannesburg", meta: "O.R. Tambo (JNB)", value: "A Few a Day" },
          { title: "From Cape Town", meta: "Cape Town International (CPT)", value: "Daily" },
        ],
        text: "The main airline into Hoedspruit. Handy if you're flying in from overseas, as it links up with most big airlines at O.R. Tambo.",
        site: "flyairlink.com", href: "https://www.flyairlink.com",
      },
      {
        slot: "logo-flysafair", name: "FlySafair", image: flysafairLogo.url,
        rows: [{ title: "From Cape Town", meta: "Cape Town International (CPT)", value: "Tue, Thu & Sat" }],
        text: "Usually the cheapest way in from Cape Town. Checked bags cost extra, so add them when you book.",
        site: "flysafair.co.za", href: "https://www.flysafair.co.za",
      },
      {
        slot: "logo-cemair", name: "CemAir", image: cemairLogo.url,
        rows: [{ title: "From George", meta: "George Airport (GRJ)", value: "Tue, Thu & Sun" }],
        text: "The only direct flight from the Garden Route, so you can do the coast & the bush in one trip.",
        site: "flycemair.co.za", href: "https://www.flycemair.co.za",
      },
    ] as GuideAirline[],
  },
  lodge: {
    intro: "Staying at a private lodge? Some fly you straight to their own airstrip in a small plane.",
    card: {
      slot: "logo-fedair", name: "FedAir", image: fedairLogo.url,
      rows: [
        { title: "Lodge Shuttles", meta: "Eastgate, Skukuza, Nelspruit & lodge airstrips", value: "Daily" },
        { title: "Private Charters", meta: "Your own plane, on your times", value: "On Request" },
      ],
      text: "Your lodge will usually book this for you. FedAir also has a lounge at Eastgate if you're waiting for a connection.",
      site: "fedair.com", href: "https://www.fedair.com",
    } as GuideAirline,
    listingsLabel: "Charters & Scenic Flights",
    note: {
      icon: "Info",
      title: "Pack Soft Bags",
      text: "Small planes have tight space & lower weight limits. Use a soft bag, not a hard suitcase, and ask your lodge what the limit is.",
    } as GuideNote,
  },
  tips: {
    tips: [
      { lead: "Book Early in the Holidays", text: "Flights fill up fast over school holidays, Easter & December, and prices go up." },
      { lead: "Book Through to Hoedspruit", text: "Flying in from overseas? Book one ticket all the way to Hoedspruit so your bags go straight through." },
      { lead: "Allow Time in Johannesburg", text: "Leave at least 2 hours to change flights at O.R. Tambo, more if you're clearing customs." },
      { lead: "Watch the Summer Storms", text: "Big storms between November & March can delay or cancel flights. Keep your phone on for updates." },
    ] as GuideTip[],
    note: {
      icon: "Clock",
      title: "The Airport is Tiny",
      text: "There's one small terminal, so check-in is quick. Get there about an hour before your flight.",
    } as GuideNote,
    button: AROUND_BUTTON,
  },
};

/* ------------------------------- SIMs & Data ------------------------------- */

export type SimOption = { title: string; badge: string; strong: boolean; text: string };

export const SIM_DATA = {
  title: "SIMs & Data",
  hero: { slot: "sim-data-hero", title: "Stay Connected in the Bush", meta: "eSIM, local SIM or roaming. Here's what works.", image: simDataImage.url } as GuideHero,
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
      { title: "Travel eSIM", badge: "Easiest", strong: true, text: "Buy it online & set it up before you fly. You're online the moment you land, with no queue. Most are data only, so no local number." },
      { title: "Local SIM", badge: "Best value", strong: false, text: "Gives you a South African number for calls, WhatsApp & booking things locally. You'll need to register it in person with your passport." },
      { title: "Roaming", badge: "No effort", strong: false, text: "Keep your own SIM and number. Usually the priciest option, so check your home network's rates before you go." },
    ] as SimOption[],
  },
  localSim: {
    intro: "By law every SIM card in South Africa has to be registered. This is called RICA. It's free, but it means a quick visit to a shop.",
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
    intro: "The big airports have network shops on arrivals. In Hoedspruit, try these.",
    note: {
      icon: "Info",
      title: "Topping Up",
      text: "Buy a data bundle rather than paying as you go, it's much cheaper. Airtime & data are sold at most tills in town.",
    } as GuideNote,
  },
  signal: [
    { icon: "Signal", lead: "Town is Fine", text: "Signal drops in & out on the reserves and inside Kruger." },
    { icon: "Wifi", lead: "Ask Your Lodge", text: "Most have WiFi, but some keep it to the main area on purpose." },
    { icon: "Download", lead: "Download Before You Go", text: "Offline maps, your bookings & this app's saved places." },
  ] as { icon: GuideIcon; lead: string; text: string }[],
};

/* ------------------------------- Local Lingo ------------------------------ */

/** A word with no `example` simply shows no third line. */
export type GuideWord = { word: string; meaning: string; example?: string };

export const LOCAL_LINGO = {
  title: "Local Lingo",
  hero: { slot: "local-lingo-hero", title: "Talk Like a Local", meta: "The words you'll hear in Hoedspruit, and what they mean.", image: localLingoImage.url } as GuideHero,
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
      { word: "Lowveld", meaning: "The warm, low-lying region around Hoedspruit. Veld means open countryside." },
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
  hero: { slot: "money-tips-hero", title: "What to Pay & What to Tip", meta: "A quick guide to money in South Africa.", image: moneyTipsImage.url } as GuideHero,
  sections: [
    { id: "cash-cards", pill: "Cash & Cards", title: "Cash & Cards" },
    { id: "tipping", pill: "Tipping", title: "Tipping" },
    { id: "on-safari", pill: "On Safari", title: "Tipping on Safari" },
    { id: "atms", pill: "ATMs", title: "ATMs" },
  ] as GuideSection[],
  cash: {
    intro: "South Africa uses the rand (R). Cards & tap to pay work almost everywhere in town, but you'll want to carry some cash on you too.",
    rows: [
      { title: "Cards", meta: "Visa & Mastercard", value: "Widely Accepted" },
      { title: "Tap to Pay", meta: "Apple Pay, Google Pay", value: "Most Tills" },
      { title: "Cash", meta: "For tips, markets, car guards", value: "Keep Some on You" },
      { title: "Notes", meta: "R10, R20, R50, R100, R200", value: "Carry R10s & R20s" },
    ] as GuideInfoRow[],
  },
  tipping: {
    intro: "Tipping is a big part of life here & many locals working in the tourism industry rely on tips. A rough guide to tipping:",
    rows: [
      { title: "Restaurants", meta: "For good service", value: "10% - 15%" },
      { title: "Petrol Attendants", meta: "More if they clean the windscreen", value: "R5 - R10" },
      { title: "Car Guards", meta: "When you get back to your car", value: "R5 - R20" },
      { title: "Housekeeping", meta: "Per day, left at the end", value: "± R50" },
    ] as GuideInfoRow[],
    notes: [
      { icon: "Banknote", title: "Tip in Cash if You Can", text: "Tips added on a card often only reach staff at the end of the week or month. Cash goes straight to them. Either are fine, but locals appreciate cash tips more." },
      { icon: "Receipt", title: "Check The Bill", text: "Some restaurants add a service charge to the bill for bigger tables. If it's there, you probably don't need to add more." },
    ] as GuideNote[],
  },
  safari: {
    intro: "Not compulsory, but if your ranger & tracker did a good job, it's how you say thanks.",
    rows: [
      { title: "Ranger", meta: "Per couple or family, per day", value: "R200 - R300" },
      { title: "Tracker", meta: "Per couple or family, per day", value: "R100 - R200" },
      { title: "Lodge Staff", meta: "Usually a shared tip box", value: "Ask at Reception" },
    ] as GuideInfoRow[],
    tipsLabel: "Good to know",
    tips: [
      { lead: "Tip At The End", text: "Give it on your last game drive or when you check out." },
      { lead: "Tip Them Separately", text: "Your ranger & tracker each get their own envelope." },
      { lead: "Ask Your Lodge", text: "Most have their own guide, especially the high-end ones." },
    ] as GuideTip[],
  },
  atms: {
    intro: "There are ATMs in the main shopping centres in town.",
  },
};

/* --------------------------------- Weather -------------------------------- */

export type GuideSeason = { name: string; months: string; temperature: string; text: string; badge?: string };

export const WEATHER = {
  title: "Weather",
  hero: { slot: "weather-hero", title: "Hot Summers, Mild Winters", meta: "What the weather's like in the lowveld, season by season.", image: weatherImage.url } as GuideHero,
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
  hero: { slot: "health-safety-hero", title: "Stay Safe, Stay Well", meta: "The basics for a healthy, worry-free stay.", image: healthSafetyImage.url } as GuideHero,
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

export type GuideProduct = { slot: string; name: string; formats: string; badge: string; whereLabel: string; where: string; image?: string };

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
      { slot: "malaria-peaceful-sleep", name: "Peaceful Sleep", image: peacefulSleepImage.url, formats: "Spray, lotion or stick", badge: "Contains DEET", whereLabel: "Where to Buy", where: "Pharmacies & supermarkets in town" },
      { slot: "malaria-tabard", name: "Tabard", image: tabardImage.url, formats: "Stick or lotion", badge: "Contains DEET", whereLabel: "Where to Buy", where: "Pharmacies & supermarkets in town" },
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

/** Each guide page's picture slots (heroes, the Malaria product photos, the airline logos), for the admin image screen. */
export const GUIDE_IMAGE_SLOTS: { slot: string; label: string; group: string }[] = [
  { slot: GETTING_HERE.hero.slot, label: GETTING_HERE.hero.title, group: "Getting Here" },
  { slot: SIM_DATA.hero.slot, label: SIM_DATA.hero.title, group: "SIMs & Data" },
  { slot: LOCAL_LINGO.hero.slot, label: LOCAL_LINGO.hero.title, group: "Local Lingo" },
  { slot: MONEY_TIPS.hero.slot, label: MONEY_TIPS.hero.title, group: "Money & Tips" },
  { slot: WEATHER.hero.slot, label: WEATHER.hero.title, group: "Weather" },
  { slot: HEALTH_SAFETY.hero.slot, label: HEALTH_SAFETY.hero.title, group: "Health & Safety" },
  ...MALARIA.repellents.products.map((p) => ({ slot: p.slot, label: p.name, group: "Malaria" })),
  { slot: GETTING_AROUND.hero.slot, label: GETTING_AROUND.hero.title, group: "Getting Around" },
  ...[...WHO_FLIES_HERE.airlines.cards, WHO_FLIES_HERE.lodge.card].map((a) => ({ slot: a.slot, label: `${a.name} Logo`, group: "Who Flies Here" })),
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
  /** Listings tagged with these subcategories, or named like this, never join the row. */
  excludeTerms?: string[];
  excludeSubcategory?: RegExp;
  excludeTitle?: RegExp;
};

const NO_CATEGORY = /$^/;
// Charter and helicopter operators, some of them also tagged as shuttles.
const AVIATION = /helicopter|charter flights?|scenic flights?|aviation|aerial/i;
// BRELL flies, but its tags only say shuttles and tours.
const AVIATION_NAMES = /^brell$/i;

// Shuttle and transfer businesses only; the rest of Transport (car hire, movers,
// couriers, airports) stays out, and so do the flying businesses.
export const SHUTTLE_LISTINGS: GuideListingRule = {
  key: "shuttles",
  categoryTerms: ["transport", "shuttle", "transfer"],
  titleTerms: [],
  category: NO_CATEGORY,
  subcategory: /shuttle|transfer/i,
  viewAll: /^transport$/i,
  excludeTerms: ["helicopter", "charter", "scenic", "aviation", "aerial"],
  excludeSubcategory: AVIATION,
  excludeTitle: AVIATION_NAMES,
};

// Taxis and private drivers, by a taxi subcategory or by name.
export const TAXI_LISTINGS: GuideListingRule = {
  key: "taxis",
  categoryTerms: ["transport", "taxi", "driver", "chauffeur"],
  titleTerms: ["taxi", "cab co", "private rides", "private driver", "chauffeur"],
  category: NO_CATEGORY,
  subcategory: /\btaxis?\b|private drivers?|chauffeur/i,
  title: /\b(taxis?|cabs?|chauffeurs?|private (rides?|drivers?))\b/i,
  viewAll: /^transport$/i,
  excludeTerms: ["helicopter", "charter", "scenic", "aviation", "aerial"],
  excludeSubcategory: AVIATION,
  excludeTitle: AVIATION_NAMES,
};

// Only there to find the six car hire companies' own listings.
export const CAR_HIRE_LISTINGS: GuideListingRule = {
  key: "car-hire",
  categoryTerms: ["transport", "car hire", "car rental"],
  titleTerms: ["avis", "budget", "first car", "europcar", "tempest", "sixt"],
  category: NO_CATEGORY,
  subcategory: /car (hire|rental)/i,
  title: /^(avis|budget|first car|europcar|tempest|sixt)\b/i,
  viewAll: /^transport$/i,
};

// Charter, helicopter and scenic flight businesses.
export const CHARTER_LISTINGS: GuideListingRule = {
  key: "charters",
  categoryTerms: ["transport", "helicopter", "charter", "scenic"],
  titleTerms: ["brell"],
  category: NO_CATEGORY,
  subcategory: /helicopter|charter flights?|scenic flights?/i,
  title: AVIATION_NAMES,
  viewAll: /^transport$/i,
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
  links: { categoryIds: string[]; inCategory: string[]; inSubcategory: string[]; excluded?: string[] },
  limit = GUIDE_LISTING_LIMIT,
): T[] => {
  const cats = new Set(links.categoryIds);
  const inCat = new Set(links.inCategory);
  const inSub = new Set(links.inSubcategory);
  const out = new Set(links.excluded ?? []);
  const seen = new Set<string>();
  const ranked: { l: T; rank: number }[] = [];
  for (const l of listings) {
    if (l.is_active === false || seen.has(l.id)) continue;
    if (out.has(l.id) || rule.excludeTitle?.test((l.title ?? "").trim())) continue;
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
