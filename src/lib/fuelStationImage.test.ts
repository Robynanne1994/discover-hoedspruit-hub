import { describe, expect, it } from "vitest";
import { FUEL_STATION_IMAGE_SLOT } from "./fuelStationImage";

describe("fuel station image shape", () => {
  it("keeps the crop at the public mobile row's 72 by 102 portrait shape", () => {
    expect(FUEL_STATION_IMAGE_SLOT.aspect).toBe(12 / 17);
    expect(FUEL_STATION_IMAGE_SLOT.aspectLabel).toBe("12:17");
    expect(FUEL_STATION_IMAGE_SLOT.box(393)).toEqual({ width: 72, height: 102 });
    expect(FUEL_STATION_IMAGE_SLOT.box(1280)).toEqual({ width: 72, height: 102 });
  });
});