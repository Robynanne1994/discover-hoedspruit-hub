import type { Tables } from "@/integrations/supabase/types";
import { escapeCell, readCsv } from "@/lib/atmCsv";

export type FuelStation = Tables<"fuel_stations">;
export const FUEL_DEFAULT_BRAND = "Independent";
export const FUEL_TEXT_FIELDS = ["title", "brand", "type", "area", "location", "phone", "google_place_id", "google_maps_link", "google_status"] as const;
export const FUEL_NUMBER_FIELDS = ["distance_from_hoedspruit_km", "google_rating", "google_reviews_count"] as const;
/** Column order of the Fuel Stations master sheet, with the exported ID first. */
export const FUEL_HEADERS = ["id", "title", "brand", "type", "area", "location", "distance_from_hoedspruit_km", "phone", "convenience_shop", "google_rating", "google_reviews_count", "google_place_id", "google_maps_link", "google_status", "is_active"] as const;
export type FuelStationPayload = Pick<FuelStation, "title"> & Partial<Omit<FuelStation, "id" | "created_at" | "title">>;
export type FuelStationImport = { id?: string; row: number; payload: FuelStationPayload };
type TextField = typeof FUEL_TEXT_FIELDS[number];
type NumberField = typeof FUEL_NUMBER_FIELDS[number];

const key = (value: string) => value.trim().replace(/\s+/g, " ").toLowerCase();

/** A station with no brand is always saved as Independent. */
export const fuelBrand = (value: string | null | undefined) => value?.trim() || FUEL_DEFAULT_BRAND;

const NUMBER_LABELS: Record<NumberField, string> = { distance_from_hoedspruit_km: "distance_from_hoedspruit_km", google_rating: "google_rating", google_reviews_count: "google_reviews_count" };

/** Blank stays empty; anything else must be a plain number that suits the column. */
export function parseFuelNumber(field: NumberField, value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (!text) return null;
  const number = Number(text);
  if (!Number.isFinite(number) || number < 0) throw new Error(`${NUMBER_LABELS[field]} must be a number of 0 or more.`);
  if (field === "google_rating" && number > 5) throw new Error("google_rating must be between 0 and 5.");
  if (field === "google_reviews_count") {
    const rounded = Math.round(number);
    if (Math.abs(number - rounded) > 1e-6) throw new Error("google_reviews_count must be a whole number.");
    return rounded;
  }
  return number;
}

export function parseConvenienceShop(value: string): boolean | null {
  const text = value.trim().toLowerCase();
  if (!text) return null;
  if (["true", "yes"].includes(text)) return true;
  if (["false", "no"].includes(text)) return false;
  throw new Error("convenience_shop must be TRUE, FALSE or blank.");
}

export function validateFuelStation(payload: FuelStationPayload) {
  if (!payload.title?.trim()) throw new Error("Title is required.");
  if (payload.google_maps_link) {
    let url: URL;
    try { url = new URL(payload.google_maps_link); } catch { throw new Error("Google Maps link must be a full http or https URL."); }
    if (!["https:", "http:"].includes(url.protocol)) throw new Error("Google Maps link must be a full http or https URL.");
  }
}

const cellFor = (station: FuelStation, field: typeof FUEL_HEADERS[number]) => {
  const value = station[field];
  if (typeof value === "boolean") return value ? "TRUE" : "FALSE";
  return value === null || value === undefined ? "" : String(value);
};

export function exportFuelStationCsv(stations: FuelStation[]) {
  return "\uFEFF" + [FUEL_HEADERS.join(","), ...stations.map(station => FUEL_HEADERS.map(field => escapeCell(cellFor(station, field))).join(","))].join("\r\n") + "\r\n";
}

export function planFuelStationImport(text: string, existing: FuelStation[]): FuelStationImport[] {
  const [header, ...rows] = readCsv(text);
  if (!header) throw new Error("CSV is empty.");
  const headers = header.map(value => value.trim().toLowerCase());
  if (!headers.includes("title")) throw new Error("CSV must include a title column.");
  if (new Set(headers).size !== headers.length) throw new Error("CSV has duplicate column headings.");
  const unknown = headers.filter(field => !FUEL_HEADERS.some(allowed => allowed === field));
  if (unknown.length) throw new Error(`Unknown columns: ${unknown.join(", ")}. Use the Fuel Stations template.`);
  if (!rows.length) throw new Error("CSV has no fuel stations to upload.");
  const seenTitles = new Set<string>(), seenIds = new Set<string>();
  return rows.map((values, index) => {
    const row = index + 2;
    try {
      if (values.length !== headers.length) throw new Error("Column count does not match the headings.");
      const cells = Object.fromEntries(headers.map((field, i) => [field, values[i].trim()]));
      const title = key(cells.title);
      if (seenTitles.has(title)) throw new Error(`Duplicate title "${cells.title}".`);
      seenTitles.add(title);
      const matches = cells.id ? existing.filter(station => station.id === cells.id) : existing.filter(station => key(station.title) === title);
      if (cells.id && !matches.length) throw new Error("Fuel station ID was not found. Leave ID blank for a new fuel station.");
      if (matches.length > 1) throw new Error("More than one fuel station has this title. Use its exported ID.");
      const matched = matches[0];
      if (matched && seenIds.has(matched.id)) throw new Error("The same fuel station appears more than once.");
      if (matched) seenIds.add(matched.id);
      if (existing.some(station => station.id !== matched?.id && key(station.title) === title)) throw new Error("Another fuel station already has this title.");
      const payload: FuelStationPayload = { title: cells.title };
      for (const field of FUEL_TEXT_FIELDS) {
        if (field === "title" || !headers.includes(field)) continue;
        if (field === "brand") payload.brand = fuelBrand(cells.brand);
        else payload[field as Exclude<TextField, "title" | "brand">] = cells[field] || null;
      }
      for (const field of FUEL_NUMBER_FIELDS) if (headers.includes(field)) payload[field] = parseFuelNumber(field, cells[field]);
      if (headers.includes("convenience_shop")) payload.convenience_shop = parseConvenienceShop(cells.convenience_shop);
      if (headers.includes("is_active")) {
        if (!/^(true|false)$/i.test(cells.is_active)) throw new Error("is_active must be TRUE or FALSE.");
        payload.is_active = cells.is_active.toLowerCase() === "true";
      } else if (!matched) payload.is_active = false;
      validateFuelStation(payload);
      return { id: matched?.id, row, payload };
    } catch (error) { throw new Error(`Row ${row}: ${error instanceof Error ? error.message : "Invalid fuel station."}`); }
  });
}

export function downloadFuelStationCsv(stations: FuelStation[], filename: string) {
  const url = URL.createObjectURL(new Blob([exportFuelStationCsv(stations)], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url; anchor.download = filename;
  document.body.appendChild(anchor); anchor.click(); anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
