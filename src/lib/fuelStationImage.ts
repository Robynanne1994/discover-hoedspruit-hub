import { fixedBox, type ImageSlot } from "./imageSlots";

/** The public row is the same fixed portrait box on every screen. */
export const FUEL_STATION_IMAGE_WIDTH = 72;
export const FUEL_STATION_IMAGE_HEIGHT = 102;

export const FUEL_STATION_IMAGE_SLOT: ImageSlot<"row", "image_url"> = {
  key: "row",
  field: "image_url",
  label: "Station Image",
  where: "The picture beside this station on the Fuel Stations page.",
  aspect: FUEL_STATION_IMAGE_WIDTH / FUEL_STATION_IMAGE_HEIGHT,
  aspectLabel: "12:17",
  box: fixedBox(FUEL_STATION_IMAGE_WIDTH, FUEL_STATION_IMAGE_HEIGHT),
  fallback: "Fuel icon when no station image is set.",
};