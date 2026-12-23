// Shared field definitions for category-aware listing management.
//
// The CSV import/export is driven by LISTING_FIELD_SPECS: a single source of truth
// for every editable column on `listings`, with type metadata so import & export
// can serialize / parse every field consistently.

import { GOOGLE_PLACE_ID_FIELD } from "@/lib/googlePlaceId";

export type FieldType =
  | "str"             // plain text (null when empty)
  | "int"             // integer
  | "float"           // numeric (e.g. google_rating)
  | "bool"            // nullable boolean ("true"/"false"/empty)
  | "bool_default_false" // boolean with non-null default (e.g. is_featured)
  | "str_array"       // pipe-separated strings
  | "json";           // JSON-encoded object (opening_hours, additional_hours)

export type FieldSpec = { type: FieldType };

export const LISTING_FIELD_SPECS = {
  // ---------- Universal: identity & content ----------
  title: { type: "str" },
  title_override: { type: "str" },
  card_primary_subcategory: { type: "str" },
  long_description: { type: "str" },
  image_url: { type: "str" },
  detail_image_url: { type: "str" },
  gallery_images: { type: "str_array" },
  location: { type: "str" },
  category_page_location: { type: "str" },

  // ---------- Universal: contacts ----------
  phone: { type: "str" },
  phone_label: { type: "str" },
  email: { type: "str" },
  email_label: { type: "str" },
  website: { type: "str" },
  website_label: { type: "str" },
  whatsapp: { type: "str" },
  whatsapp_label: { type: "str" },
  additional_phones: { type: "str_array" },
  additional_phone_labels: { type: "str_array" },
  additional_emails: { type: "str_array" },
  additional_email_labels: { type: "str_array" },
  additional_whatsapps: { type: "str_array" },
  additional_whatsapp_labels: { type: "str_array" },
  additional_websites: { type: "str_array" },
  additional_website_labels: { type: "str_array" },
  action_phone_index: { type: "int" },
  action_email_index: { type: "int" },
  action_whatsapp_index: { type: "int" },
  action_website_index: { type: "int" },
  facebook: { type: "str" },
  instagram: { type: "str" },
  other_socials: { type: "str_array" },
  other_socials_labels: { type: "str_array" },

  // ---------- Universal: maps & reviews ----------
  google_maps_link: { type: "str" },
  google_rating: { type: "float" },
  google_reviews_count: { type: "int" },
  google_reviews_url: { type: "str" },
  // Back-office only: the handle the ratings sync fetches by. Never rendered.
  google_place_id: { type: "str" },
  is_active: { type: "bool" },

  // ---------- Universal: misc ----------
  is_featured: { type: "bool_default_false" },
  opening_hours: { type: "json" },
  // What opening_hours is the schedule *of*, and any further schedules the
  // same listing keeps — a kitchen that shuts at 21:00 and a bar that doesn't.
  opening_hours_label: { type: "str" },
  additional_hours: { type: "json" },
  // General hours on any SA public holiday; see publicHolidayHours.
  public_holiday_hours: { type: "str" },
  // One-off dates (festive season): "24 Dec 2026: 08:00 - 13:00|25 Dec 2026: Closed".
  special_hours_label: { type: "str" },
  special_open_hours: { type: "str" },
  good_to_know: { type: "str_array" },

  // ---------- Universal: app downloads ----------
  app_name: { type: "str" },
  app_links: { type: "str_array" },
  menus: { type: "str_array" },
  menu_labels: { type: "str_array" },

  // ---------- Universal: custom blocks ----------
  custom_title_1: { type: "str" },
  custom_text_1: { type: "str" },
  custom_title_2: { type: "str" },
  custom_text_2: { type: "str" },
  custom_title_3: { type: "str" },
  custom_text_3: { type: "str" },

  // ---------- Restaurant ----------
  show_attributes: { type: "bool_default_false" },
  good_for_kids: { type: "bool" },
  pets_allowed: { type: "bool" },
  wheelchair_friendly: { type: "bool" },
  price_level: { type: "int" },
  meal: { type: "str_array" },
  vibe: { type: "str_array" },
  cuisine: { type: "str_array" },
  foods: { type: "str_array" },
  seating: { type: "str_array" },
  service_type: { type: "str_array" },
  kids_playground: { type: "bool" },
  smoking_allowed: { type: "bool" },
  kids_menu: { type: "bool" },
  high_chairs: { type: "bool" },
  nappy_changing_station: { type: "bool" },
  wheelchair_car_park: { type: "bool" },
  wheelchair_entrance: { type: "bool" },
  wheelchair_seating: { type: "bool" },
  wheelchair_toilet: { type: "bool" },
  has_toilet: { type: "bool" },
  has_wifi: { type: "bool" },
  has_free_wifi: { type: "bool" },
  has_wine_list: { type: "bool" },
  has_cocktails: { type: "bool" },
  has_craft_beer: { type: "bool" },
  has_smoothies: { type: "bool" },
  has_coffee: { type: "bool" },
  has_champagne: { type: "bool" },
  has_milkshakes: { type: "bool" },
  has_mocktails: { type: "bool" },
  has_beers_ciders: { type: "bool" },
  has_iced_coffee: { type: "bool" },
  is_franchise: { type: "bool" },
  drive_through: { type: "bool" },

  // ---------- Shopping ----------
  air_conditioned: { type: "bool" },
  payment_methods: { type: "str_array" },
  delivery_available: { type: "bool" },
  "shop_in-store": { type: "bool" },
  order_online: { type: "bool" },
  parking_available: { type: "bool" },
  local_products: { type: "bool" },
  shop_type: { type: "str" },
  curio_or_gifts: { type: "bool" },
  primary_product_categories: { type: "str_array" },
  product_categories: { type: "str_array" },
  price_range: { type: "str" },

  // ---------- Accommodation ----------
  property_type: { type: "str" },
  amenities: { type: "str_array" },
  sleeps: { type: "int" },
  min_nights: { type: "int" },
  exclusive_use: { type: "bool" },
  self_catering: { type: "str" },
  km_from_town: { type: "str" },
  has_restaurant: { type: "bool" },
  has_bar: { type: "bool" },
  has_room_service: { type: "bool" },
  has_breakfast: { type: "bool" },
  breakfast_included: { type: "bool" },
  has_swimming_pool: { type: "bool" },
  has_laundry: { type: "bool" },
  child_friendly: { type: "bool" },
  has_spa: { type: "bool" },
  has_fitness_centre: { type: "bool" },
  has_airport_shuttle: { type: "bool" },
  airport_shuttle_free: { type: "bool" },
  has_aircon: { type: "bool" },
  has_wifi_accom: { type: "bool" },
  has_free_parking: { type: "bool" },
  has_secure_parking: { type: "bool" },
  avg_price_per_person_per_night: { type: "str" },
  avg_price_per_couple_per_night: { type: "str" },
  rooms_count: { type: "int" },
  // Graded star rating of the stay (1-5), not a review score.
  star_rating: { type: "int" },

  // ---------- NGO ----------
  cause: { type: "str" },
  impact: { type: "str" },
  ways_to_give: { type: "str" },
  volunteering: { type: "str" },
  visiting: { type: "str" },

  // ---------- Trades & Services ----------
  business_started_year: { type: "int" },
  after_hours_available: { type: "bool" },
  callout_fee: { type: "bool" },
  specialities: { type: "str" },
  emergency_24hr: { type: "bool" },
  

  // ---------- Home & Garden ----------
  services_offered: { type: "str_array" },

  // ---------- Weddings & Events (venues) ----------
  event_types: { type: "str_array" },
  venue_onsite_accommodation: { type: "bool" },
  venue_accommodation_sleeps: { type: "int" },
  venue_guest_capacity: { type: "int" },
  venue_indoor_outdoor: { type: "str" },
  venue_style_tags: { type: "str_array" },
  venue_setting_types: { type: "str_array" },

  // ---------- Wellness & Beauty ----------
  treatments: { type: "str_array" },
  treatment_filters: { type: "str_array" },

  // ---------- Health & Medical ----------
  // One cell: "Name|Title||Name 2|Title 2" (healthMedical parses it).
  practitioners: { type: "str" },
  medical_aid: { type: "str_array" },
  consultation_options: { type: "str_array" },
  patients: { type: "str_array" },
  appointment_policy: { type: "str" },
  services: { type: "str_array" },
} as const satisfies Record<string, FieldSpec>;

export type ListingFieldName = keyof typeof LISTING_FIELD_SPECS;

// ----- Field groupings used for CSV header selection per category -----

// The universal CSV owns these. A category CSV never writes them — see
// CATEGORY_CARD_LABEL_FIELD below and the import in AdminImport.tsx.
// `card_primary_subcategory` is deliberately not here: it is per-category.
export const UNIVERSAL_FIELDS = [
  "title", "long_description",
  "good_to_know",
  // Images (image_url, detail_image_url, gallery_images) are deliberately absent:
  // they are managed in the backend editor only and never travel via CSV.
  "location",
  "category_page_location",
  "km_from_town",
  // Each contact cell holds every number/address pipe-separated, labels positional
  // in the column after it; extras are split out on import (listingContactCsv).
  "phone", "phone_label", "whatsapp", "whatsapp_label",
  "email", "email_label", "website", "website_label",
  "facebook", "instagram", "other_socials", "other_socials_labels",
  "google_maps_link", "google_rating", "google_reviews_count", "google_reviews_url",
  // Hours cells carry their own labels ("Restaurant {json}"); see listingHoursCsv.
  // details_display_mode is deliberately absent: it is set in the backend editor only.
  "opening_hours", "additional_hours", "public_holiday_hours",
  "special_hours_label", "special_open_hours",
  "app_name", "app_links",
  "menus", "menu_labels",
  "custom_title_1", "custom_text_1",
  "custom_title_2", "custom_text_2",
  "custom_title_3", "custom_text_3",

] as const;


// The card eyebrow label, chosen per category rather than per listing.
//
// A listing can sit in both "Home & Garden" and "Building & Renovation" and
// should read "Nurseries" on one category page and "Builders" on the other, so
// the value belongs to the listing's row in `listing_categories`, not to the
// listing. That is why it is a column on every category CSV and on none of the
// universal one: which label is right depends on which category you're looking
// at, and the universal sheet has no category to answer for.
export const CATEGORY_CARD_LABEL_FIELD = "card_primary_subcategory";

// ----- The two junction columns, split the same way -----

// Which categories a listing belongs to. One answer for the whole listing, so
// it is asked once, on the universal sheet. A category sheet never carries it:
// being a row on the Home & Garden sheet IS that listing's Home & Garden
// membership, and asking it to also re-state "Home & Garden | Building &
// Renovation" in a column is a second copy of the same fact to keep in step.
export const CATEGORY_MEMBERSHIP_FIELD = "categories";

// Which subcategories a listing has — per category, like the card label. A
// listing in both Home & Garden and Building & Renovation has "Nurseries" under
// one and "Builders" under the other, and neither list makes sense on the other
// sheet. So each category CSV carries only its own category's subcategories,
// and the universal sheet carries none: it has no category to scope them to.
export const CATEGORY_SUBCATEGORY_FIELD = "subcategories";

export const RESTAURANT_ONLY_FIELDS = [
  "good_for_kids", "pets_allowed", "wheelchair_friendly", "price_level",
  "meal", "vibe", "cuisine", "foods", "seating", "service_type",
  "kids_playground", "smoking_allowed",
  "kids_menu", "high_chairs", "nappy_changing_station",
  "wheelchair_car_park", "wheelchair_entrance", "wheelchair_seating", "wheelchair_toilet",
  "has_toilet", "has_wifi", "has_free_wifi",
  "has_wine_list", "has_cocktails", "has_craft_beer", "has_smoothies", "has_coffee",
  "has_champagne", "has_milkshakes", "has_mocktails", "has_beers_ciders", "has_iced_coffee",
  "is_franchise", "drive_through",
] as const;

export const SHOPPING_ONLY_FIELDS = [
  "air_conditioned", "payment_methods", "delivery_available",
  "shop_in-store", "order_online", "parking_available", "wheelchair_friendly", "local_products",
  "shop_type", "curio_or_gifts", "primary_product_categories", "product_categories", "price_range",
] as const;

export const ACCOMMODATION_ONLY_FIELDS = [
  // `amenities` is deliberately absent: every amenity has its own true/false
  // column below, so the free-text list only ever repeated them.
  "property_type",
  "star_rating",
  "sleeps", "rooms_count", "min_nights", "exclusive_use", "self_catering",
  "pets_allowed",
  "has_restaurant", "has_bar", "has_room_service", "has_breakfast", "breakfast_included",
  "has_swimming_pool", "has_laundry", "child_friendly", "has_spa", "has_fitness_centre",
  "has_airport_shuttle", "airport_shuttle_free", "has_aircon", "has_wifi_accom",
  "has_free_parking", "has_secure_parking", "wheelchair_friendly",
  "price_range",
  "avg_price_per_person_per_night", "avg_price_per_couple_per_night",
] as const;

export const NGO_ONLY_FIELDS = [
  "cause", "impact", "ways_to_give", "volunteering", "visiting",
] as const;

export const TRADES_ONLY_FIELDS = [
  "business_started_year",
  "after_hours_available", "callout_fee", "emergency_24hr",
  "specialities",
] as const;

export const HOME_GARDEN_ONLY_FIELDS = [
  "services_offered",
] as const;

export const WEDDINGS_EVENTS_ONLY_FIELDS = [
  "event_types",
  "venue_onsite_accommodation", "venue_accommodation_sleeps", "venue_guest_capacity",
  "venue_indoor_outdoor", "venue_style_tags", "venue_setting_types",
] as const;

export const WELLNESS_BEAUTY_ONLY_FIELDS = [
  "treatments",
  "treatment_filters",
] as const;

export const HEALTH_MEDICAL_ONLY_FIELDS = [
  "practitioners", "medical_aid", "consultation_options", "patients", "appointment_policy", "services",
] as const;

// ----- Category detection -----

export const RESTAURANT_CATEGORY_PATTERN = /restaurant|caf[eé]/i;
export const SHOPPING_CATEGORY_PATTERN = /^shopping$/i;
export const ACCOMMODATION_CATEGORY_PATTERN = /^accommodation$/i;
export const NGO_CATEGORY_PATTERN = /ngo|volunteer/i;
export const WEDDINGS_EVENTS_CATEGORY_PATTERN = /weddings?\s*(&|and)?\s*events?/i;
export const TRADES_CATEGORY_PATTERN = /trades?\s*(&|and)?\s*services?/i;
export const HOME_GARDEN_CATEGORY_PATTERN = /home\s*(&|and)?\s*garden/i;
export const WELLNESS_BEAUTY_CATEGORY_PATTERN = /wellness\s*(&|and)?\s*beauty/i;
export const HEALTH_MEDICAL_CATEGORY_PATTERN = /health\s*(&|and)?\s*medical/i;

export function isRestaurantCategory(t: string): boolean { return RESTAURANT_CATEGORY_PATTERN.test(t); }
export function isShoppingCategory(t: string): boolean { return SHOPPING_CATEGORY_PATTERN.test(t); }
export function isAccommodationCategory(t: string): boolean { return ACCOMMODATION_CATEGORY_PATTERN.test(t); }
export function isNGOCategory(t: string): boolean { return NGO_CATEGORY_PATTERN.test(t); }
export function isTradesCategory(t: string): boolean { return TRADES_CATEGORY_PATTERN.test(t); }
export function isHomeGardenCategory(t: string): boolean { return HOME_GARDEN_CATEGORY_PATTERN.test(t); }
export function isWeddingsEventsCategory(t: string): boolean { return WEDDINGS_EVENTS_CATEGORY_PATTERN.test(t); }
export function isWellnessBeautyCategory(t: string): boolean { return WELLNESS_BEAUTY_CATEGORY_PATTERN.test(t); }
export function isHealthMedicalCategory(t: string): boolean { return HEALTH_MEDICAL_CATEGORY_PATTERN.test(t); }

// Get all CSV headers (including the virtual `subcategories`) for a category.
// De-duplicates because some category groups overlap (e.g. wheelchair_friendly).
//
// A category CSV carries only what belongs to that category: the card label, the
// category's own fields, and its own subcategories. Every universal column
// (location, contacts, descriptions, opening hours, the listing's category set,
// the back-office Place ID …) is owned by the universal CSV and is not editable
// here — see the import. Nothing appears on both sheets, so there is never a
// second copy of a column to keep in step.
export function getCSVHeadersForCategory(categoryTitle: string | null): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  const push = (fields: readonly string[]) => {
    for (const f of fields) {
      if (!seen.has(f)) { seen.add(f); out.push(f); }
    }
  };
  // `title` is how a row finds its listing, so it travels on every CSV.
  // The two per-category junction columns sit together at the front: the card
  // label, then this category's subcategories.
  push(["title", CATEGORY_CARD_LABEL_FIELD, CATEGORY_SUBCATEGORY_FIELD]);
  if (categoryTitle && isRestaurantCategory(categoryTitle)) push(RESTAURANT_ONLY_FIELDS);
  if (categoryTitle && isShoppingCategory(categoryTitle)) push(SHOPPING_ONLY_FIELDS);
  if (categoryTitle && isAccommodationCategory(categoryTitle)) push(ACCOMMODATION_ONLY_FIELDS);
  if (categoryTitle && isNGOCategory(categoryTitle)) push(NGO_ONLY_FIELDS);
  if (categoryTitle && isTradesCategory(categoryTitle)) push(TRADES_ONLY_FIELDS);
  if (categoryTitle && isHomeGardenCategory(categoryTitle)) push(HOME_GARDEN_ONLY_FIELDS);
  if (categoryTitle && isWeddingsEventsCategory(categoryTitle)) push(WEDDINGS_EVENTS_ONLY_FIELDS);
  if (categoryTitle && isWellnessBeautyCategory(categoryTitle)) push(WELLNESS_BEAUTY_ONLY_FIELDS);
  if (categoryTitle && isHealthMedicalCategory(categoryTitle)) push(HEALTH_MEDICAL_ONLY_FIELDS);
  return out;
}

// Headers for the "All Categories (Universal)" CSV: universals plus the
// listing's category set, then Place ID, Featured and Active in their requested
// slots — is_featured sits immediately before is_active.
//
// This sheet is the source of truth for every field on it. Nothing here appears
// on a category CSV, so the two uploads can never disagree about a listing.
export function getUniversalCSVHeaders(): string[] {
  return [...UNIVERSAL_FIELDS, CATEGORY_MEMBERSHIP_FIELD, GOOGLE_PLACE_ID_FIELD, "is_featured", "is_active"];
}


// Return the set of category-specific DB field names for a category (no virtual cols, no universals).
export function getCategorySpecificFields(categoryTitle: string | null): string[] {
  const groups: readonly (readonly string[])[] = [
    categoryTitle && isRestaurantCategory(categoryTitle) ? RESTAURANT_ONLY_FIELDS : [],
    categoryTitle && isShoppingCategory(categoryTitle) ? SHOPPING_ONLY_FIELDS : [],
    categoryTitle && isAccommodationCategory(categoryTitle) ? ACCOMMODATION_ONLY_FIELDS : [],
    categoryTitle && isNGOCategory(categoryTitle) ? NGO_ONLY_FIELDS : [],
    categoryTitle && isTradesCategory(categoryTitle) ? TRADES_ONLY_FIELDS : [],
    categoryTitle && isHomeGardenCategory(categoryTitle) ? HOME_GARDEN_ONLY_FIELDS : [],
    categoryTitle && isWeddingsEventsCategory(categoryTitle) ? WEDDINGS_EVENTS_ONLY_FIELDS : [],
    categoryTitle && isWellnessBeautyCategory(categoryTitle) ? WELLNESS_BEAUTY_ONLY_FIELDS : [],
    categoryTitle && isHealthMedicalCategory(categoryTitle) ? HEALTH_MEDICAL_ONLY_FIELDS : [],
  ];
  const out = new Set<string>();
  for (const g of groups) for (const f of g) out.add(f);
  return Array.from(out);
}

// Return the universal DB fields (excludes virtual `categories` / `subcategories`).
// google_place_id rides along here because the universal sheet is the one place
// it can be filled in.
export function getUniversalDbFields(): string[] {
  return [...UNIVERSAL_FIELDS, GOOGLE_PLACE_ID_FIELD, "is_featured", "is_active"];
}

// The universal columns a category upload refuses to write, so that the
// universal sheet (or the backend editor) stays the only thing that can change
// them. `title` is the one exception: it is the row's match key rather than a
// value, so a category sheet still carries it. google_place_id is in here like
// any other universal — a copy left on an older category export is read past
// rather than written, and so is a leftover `categories` column.
export function getUniversalContentFields(): string[] {
  return [
    ...UNIVERSAL_FIELDS.filter((f) => f !== "title"),
    CATEGORY_MEMBERSHIP_FIELD,
    GOOGLE_PLACE_ID_FIELD,
    "is_featured",
    "is_active",
  ];
}

