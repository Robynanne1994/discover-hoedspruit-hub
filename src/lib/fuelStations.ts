import type { Tables } from "@/integrations/supabase/types";

export type PublicFuelStation = Pick<
  Tables<"fuel_stations">,
  "id" | "title" | "brand" | "area" | "location" | "distance_from_hoedspruit_km" | "phone" | "google_maps_link"
> & Pick<Partial<Tables<"fuel_stations">>, "image_url">;

export type FuelStationGroup = { label: string; stations: PublicFuelStation[] };

export const FUEL_TOWN_LABEL = "HOEDSPRUIT TOWN";
export const FUEL_SURROUNDS_LABEL = "SURROUNDING AREAS";

const text = (value: string | null | undefined) => value?.trim() ?? "";
const distance = (station: PublicFuelStation) =>
  station.distance_from_hoedspruit_km === null || station.distance_from_hoedspruit_km === undefined
    ? Number.POSITIVE_INFINITY
    : Number(station.distance_from_hoedspruit_km);

/** Town first, then every other area in one group; nearest first; an empty group is dropped. */
export const fuelStationGroups = (stations: PublicFuelStation[]): FuelStationGroup[] => {
  const sorted = [...stations].sort((a, b) => distance(a) - distance(b) || a.title.localeCompare(b.title));
  const inTown = (station: PublicFuelStation) => text(station.area).toLocaleLowerCase() === "hoedspruit town";
  return [
    { label: FUEL_TOWN_LABEL, stations: sorted.filter(inTown) },
    { label: FUEL_SURROUNDS_LABEL, stations: sorted.filter((station) => !inTown(station)) },
  ].filter((group) => group.stations.length > 0);
};

/** "0.2km from town": no space before km and no trailing zeros. */
export const fuelDistanceLabel = (km: number | string | null | undefined): string | null => {
  if (km === null || km === undefined || km === "") return null;
  const value = Number(km);
  return Number.isFinite(value) ? `${value}km from town` : null;
};

/** Brand as shown to visitors; a blank brand reads "Independent", as it is saved. */
export const fuelBrandLabel = (brand: string | null | undefined) => text(brand) || "Independent";

/** The stored Maps link when it is a real web link, otherwise a Maps search of title and location. */
export const fuelStationMapsHref = (station: Pick<PublicFuelStation, "title" | "location" | "google_maps_link">): string => {
  const link = text(station.google_maps_link);
  if (link) {
    try {
      const url = new URL(link);
      if (url.protocol === "https:" || url.protocol === "http:") return link;
    } catch {
      // An invalid stored link falls through to the search.
    }
  }
  const query = [text(station.title), text(station.location)].filter(Boolean).join(" ");
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
};

/** Dial link for the Call button, or null when there is no number to call. */
export const fuelStationTelHref = (phone: string | null | undefined): string | null => {
  const digits = text(phone).replace(/[^\d+]/g, "");
  return /\d/.test(digits) ? `tel:${digits}` : null;
};
