// Reference/format strings for each listing CSV column.
//
// Used to render an extra "reference row" at the top of every exported CSV
// (and downloaded template) so editors know exactly which values are allowed
// per field. The reference row is identified by a leading `#` in the title
// cell and is skipped on import.

import { LISTING_FIELD_SPECS, type FieldType } from "@/lib/categoryFields";
import { MEAL_OPTIONS } from "@/lib/restaurantOptions";
import { MEDICAL_AID_OPTIONS, CONSULTATION_OPTIONS, PATIENT_OPTIONS, APPOINTMENT_POLICY_OPTIONS } from "@/lib/healthMedical";

// Option lists — kept in sync with the choices rendered in the listings editor.
const VIBE_OPTIONS = ["Casual", "Social", "Fancy", "Scenic", "Romantic", "Hidden Gem", "Late Nights", "Good for Remote Work", "Cosy", "Rustic", "Lively", "Bushveld Feel", "Local Favourite", "Instagrammable", "Quiet Space"];
const CUISINE_OPTIONS = ["Italian", "Indian", "Mexican", "Asian", "African", "Portuguese", "American", "Vegan", "Vegetarian", "Healthy Eats"];
const FOODS_OPTIONS = ["Burgers", "Pizzas", "Seafood", "Sushi", "Grill", "Ribs", "Steaks", "Tapas", "Pasta", "Baked Goods", "Fast Food", "Gelato", "Wraps", "Salads", "Chicken", "Sandwiches"];
const SEATING_OPTIONS = ["Indoor", "Outdoor", "Bar"];
const SERVICE_TYPE_OPTIONS = ["Sit Down", "Takeaway", "Delivery"];
const PAYMENT_METHOD_OPTIONS = ["Cash", "Card", "EFT", "Account", "Zapper", "SnapScan", "Credit"];
const SHOP_TYPE_OPTIONS = ["Speciality Shops", "Independent Shops", "Studios & Workshops", "Chains & Franchises", "Pop-ups & Online Shops", "Trade & Wholesale Suppliers", "Secondhand & Thrift Shops", "Farmstalls & Markets", "Showrooms", "Shopping Centres"];
const ACCOMMODATION_PRICE_RANGE_OPTIONS = ["Budget", "Mid-range", "Luxury"];
const PROPERTY_TYPE_OPTIONS = ["Lodge", "Hotel", "Guest House", "Bed & Breakfast", "Self-Catering", "Villa", "Cottage", "Chalet", "Apartment", "Camping", "Glamping", "Bush Camp", "Backpackers", "Farm Stay", "Other"];
const SERVICES_OFFERED_OPTIONS = ["Nursery", "Landscaping", "Garden maintenance", "Irrigation", "Tree felling/pruning", "Bush Clearing", "Swimming Pool Services", "Interior design", "Upholstery", "Equipment rental", "Equipment servicing/repairs"];
const EVENT_TYPES_OPTIONS = ["Weddings", "Corporate", "Birthdays", "Private functions", "Conferences", "Baby showers", "Kids parties", "Fundraisers", "Festivals"];
const VENUE_STYLE_TAG_OPTIONS = ["Rustic", "Modern", "Classic", "Boho", "Safari", "Minimalist", "Vintage", "Romantic"];
const VENUE_SETTING_OPTIONS = ["Bush", "Garden", "Riverside", "Farm", "Town", "Lodge"];
const VENUE_INDOOR_OUTDOOR_OPTIONS = ["Indoor", "Outdoor", "Both"];

// Field-specific overrides. When a field is not here, we fall back to the
// generic reference for its FieldType (see `formatReferenceForType`).
const FIELD_REFERENCE_OVERRIDES: Record<string, string> = {
  "shop_in-store": "TRUE or FALSE (leave blank to keep, \"-\" to clear)",
  // Virtual / categorical
  categories: "pipe-separated category names — every category this listing belongs to, e.g. Home & Garden | Building & Renovation. Set here only: the category sheets never ask again. Leave blank to keep the stored ones",
  subcategories: "pipe-separated subcategory names for THIS category only, e.g. Nurseries | Landscaping — the same listing's subcategories under its other categories are filled in on those categories' sheets. Leave blank to keep the stored ones, \"-\" to clear them",
  card_primary_subcategory: "the single label shown on the listing card on THIS category's page only — this category's name, or one of its subcategories. Leave blank to keep the stored label, \"-\" to auto-pick the first populated subcategory",


  // Universal scalars with notable formats
  price_level: "integer 1–4 (1 = $, 4 = $$$$)",
  google_rating: "decimal 0–5, e.g. 4.5",
  google_reviews_count: "integer, e.g. 128",
  opening_hours: `JSON, e.g. {"monday":"09:00 - 17:00","tuesday":"closed"}. When the listing has extra sets of hours, put this set's label first with one space, e.g. Restaurant {"monday":"10:30 - 21:00"}`,
  additional_hours: `extra sets of hours, label then one space then JSON, several separated by | with no spaces, e.g. Bar {"monday":"16:00 - 00:00"}|Lodge {"monday":"08:00 - 17:00"}. Leave blank to keep, "-" to clear`,
  public_holiday_hours: `hours kept on any South African public holiday: Closed, Normal Hours, Always Open, By Appointment or times such as 08:00 - 13:00 (comma between sessions). With extra sets of hours, one value per set separated by || in the same order, e.g. 10:00 - 15:00||Closed. Leave blank to keep, "-" to clear`,
  special_hours_label: "title for each set of special hours, several separated by |, e.g. Kitchen Festive Hours|Bar Festive Hours",
  special_open_hours: "DD Mon YYYY: open - close, several separated by |, e.g. 24 Dec 2026: 08:00 - 13:00|25 Dec 2026: Closed; a second set follows ||",
  gallery_images: "pipe-separated image URLs",
  image_url: "single image URL",
  detail_image_url: "single image URL",
  category_page_location: "optional shorter location for the cards on category pages only. Leave blank and the cards show the location column as is. The listing's own page always shows the location column",
  google_maps_link: "URL",
  google_reviews_url: "URL",
  google_place_id: "back-office only, never shown in the app: the listing's Google Place ID (e.g. ChIJN1t_tDeuEmsRUsoyG83frY4), which is what the nightly sync fetches the rating and review count with. Leave blank to let the sync find it itself; fill it in for listings it can't match. A full Places URL is fine too, the ID is read out of it",
  facebook: "URL",
  instagram: "URL",
  other_socials: "pipe-separated URLs, e.g. https://youtube.com/...|https://tiktok.com/...",
  other_socials_labels: "pipe-separated platform names in the same order, e.g. YouTube|TikTok",
  phone: "pipe-separated numbers, no spaces around |",
  phone_label: "pipe-separated labels in the same order as phone; - keeps an unlabelled slot, e.g. -|Lodge",
  whatsapp: "pipe-separated WhatsApp numbers",
  whatsapp_label: "pipe-separated labels in the same order as whatsapp; - keeps an unlabelled slot",
  email: "pipe-separated email addresses",
  email_label: "pipe-separated labels in the same order as email; - keeps an unlabelled slot",
  website: "pipe-separated URLs",
  website_label: "pipe-separated labels in the same order as website, e.g. Website|Booking",
  km_from_town: "numeric km from town centre, e.g. 5",
  good_to_know: `pipe-separated highlights shown as "Good to know" chips, e.g. Self-catering | Rim-flow pool | Pet friendly (leave blank to hide the card)`,

  // Restaurant
  meal: `pipe-separated, options: ${MEAL_OPTIONS.join(" | ")}`,
  vibe: `pipe-separated, options: ${VIBE_OPTIONS.join(" | ")}`,
  cuisine: `pipe-separated, options: ${CUISINE_OPTIONS.join(" | ")}`,
  foods: `pipe-separated, options: ${FOODS_OPTIONS.join(" | ")}`,
  seating: `pipe-separated, options: ${SEATING_OPTIONS.join(" | ")}`,
  service_type: `pipe-separated, options: ${SERVICE_TYPE_OPTIONS.join(" | ")}`,

  // Shopping
  payment_methods: `pipe-separated, options: ${PAYMENT_METHOD_OPTIONS.join(" | ")}`,
  shop_type: `one of: ${SHOP_TYPE_OPTIONS.join(" | ")}`,
  primary_product_categories: "pipe-separated free text — filters only: the values offered as Product Categories filters on the shopping page. Never shown on the front end",
  product_categories: "pipe-separated free text — the product categories shown on the listing page. Never used as filters",
  price_range: `one of: ${ACCOMMODATION_PRICE_RANGE_OPTIONS.join(" | ")} (Accommodation), or free text (Shopping)`,

  // Accommodation
  amenities: "pipe-separated free text, e.g. Pool | Wi-Fi | Air-con",
  sleeps: "integer total adult guest capacity",
  min_nights: "integer, minimum number of nights per stay",
  exclusive_use: "TRUE or FALSE (leave blank for unknown)",
  self_catering: "TRUE, FALSE or BOTH (leave blank for unknown)",
  rooms_count: "integer",
  avg_price_per_person_per_night: "text, e.g. R1 200",
  avg_price_per_couple_per_night: "text, e.g. R2 400",
  star_rating: "integer 1-5, the graded star rating of the stay",
  property_type: `free text, new values allowed. Common: ${PROPERTY_TYPE_OPTIONS.join(" | ")}`,

  // Home & Garden
  services_offered: `pipe-separated, options: ${SERVICES_OFFERED_OPTIONS.join(" | ")}`,

  // Weddings & Events
  event_types: `pipe-separated, options: ${EVENT_TYPES_OPTIONS.join(" | ")}`,
  venue_style_tags: `pipe-separated, options: ${VENUE_STYLE_TAG_OPTIONS.join(" | ")}`,
  venue_setting_types: `pipe-separated, options: ${VENUE_SETTING_OPTIONS.join(" | ")}`,
  venue_indoor_outdoor: `one of: ${VENUE_INDOOR_OUTDOOR_OPTIONS.join(" | ")}`,
  venue_guest_capacity: "integer",
  venue_accommodation_sleeps: "integer",

  // Trades & Services
  business_started_year: "integer year, e.g. 2010",

  // Wellness & Beauty
  treatments: "pipe-separated free text",
  treatment_filters: "pipe-separated treatments, e.g. Massage|Facials|Waxing (no spaces around |)",

  // Health & Medical
  practitioners: "name and professional title, repeatable in one cell: Name|Title||Name 2|Title 2||Name 3|Title 3",
  medical_aid: `one or more separated by | with no spaces, options: ${MEDICAL_AID_OPTIONS.join("|")}`,
  consultation_options: `one or more separated by | with no spaces, options: ${CONSULTATION_OPTIONS.join("|")}`,
  patients: `one or more separated by | with no spaces, options: ${PATIENT_OPTIONS.join("|")}`,
  appointment_policy: `one option only: ${APPOINTMENT_POLICY_OPTIONS.join(" / ")}`,
  services: "any text, several separated by | with no spaces, e.g. Vaccinations|X-rays|Minor Surgery",

  // Additional contacts
};

function formatReferenceForType(type: FieldType): string {
  switch (type) {
    case "str": return "text";
    case "int": return "integer";
    case "float": return "decimal";
    case "bool": return "true / false (leave blank for unknown)";
    case "bool_default_false": return "true / false";
    case "str_array": return "pipe-separated values";
    case "json": return "JSON object";
  }
}

export function getFieldReference(field: string): string {
  if (FIELD_REFERENCE_OVERRIDES[field]) return FIELD_REFERENCE_OVERRIDES[field];
  const spec = (LISTING_FIELD_SPECS as Record<string, { type: FieldType } | undefined>)[field];
  if (!spec) return "";
  return formatReferenceForType(spec.type);
}

export const REFERENCE_ROW_TITLE = "# REFERENCE ROW — delete this row before importing";

// Build the reference row cells for the given headers. The `title` cell holds
// REFERENCE_ROW_TITLE so the importer can detect & skip it.
export function buildReferenceRow(headers: string[]): string[] {
  return headers.map((h) => {
    if (h === "title") return REFERENCE_ROW_TITLE;
    return getFieldReference(h);
  });
}
