import { describe, it, expect } from "vitest";
import {
  DAY_TRIPS, PLAN_YOUR_STAY, TOURISTS_HERO, TOURISTS_IMAGE_SLOTS, TOURISTS_LINGO_HREF, TOURISTS_NUMBERS, TOURISTS_TILES,
  dialHref, readTouristsImages,
} from "./touristsCorner";

describe("Tourists Corner content", () => {
  it("dials the three saved numbers", () => {
    expect(TOURISTS_NUMBERS.map((r) => [r.label, dialHref(r.number)])).toEqual([
      ["Emergency from a mobile", "tel:112"],
      ["Police", "tel:10111"],
      ["Nearest hospital", "tel:0103000280"],
    ]);
  });

  it("gives a row with no number no dialler link", () => {
    expect(dialHref(undefined)).toBeNull();
    expect(dialHref(" ")).toBeNull();
  });

  it("gives the hero and every Plan Your Stay and Day Trips card its own image slot", () => {
    const slots = TOURISTS_IMAGE_SLOTS.map((s) => s.slot);
    expect(slots).toEqual([TOURISTS_HERO.slot, ...PLAN_YOUR_STAY.map((c) => c.slot), ...DAY_TRIPS.map((c) => c.slot)]);
    expect(new Set(slots).size).toBe(8);
  });

  it("sends the seven built tiles to their own pages and leaves the rest on Tourists Corner", () => {
    expect(TOURISTS_TILES).toHaveLength(8);
    expect(TOURISTS_TILES.filter((t) => t.href !== "/tourists-corner").map((t) => [t.label, t.href])).toEqual([
      ["Getting Here", "/tourists-corner/getting-here"],
      ["Money & Tips", "/tourists-corner/money-tips"],
      ["Health & Safety", "/tourists-corner/health-safety"],
      ["Weather", "/tourists-corner/weather"],
      ["SIMs & Data", "/tourists-corner/sim-data"],
      ["Getting Around", "/tourists-corner/getting-around"],
      ["Local Lingo", "/tourists-corner/local-lingo"],
    ]);
    expect(TOURISTS_TILES.map((t) => t.label)).toEqual([
      "Getting Here", "Kruger Gates", "Money & Tips", "Health & Safety", "Weather", "SIMs & Data", "Getting Around", "Local Lingo",
    ]);
    expect(TOURISTS_TILES[6].icon).toBe("Bus");
    expect(TOURISTS_LINGO_HREF).toBe("/tourists-corner/local-lingo");
  });

  it("leaves Blyde River Canyon and Kruger Self-Drive without a second line", () => {
    expect(DAY_TRIPS.map((t) => t.meta ?? null)).toEqual([null, "Full day out", null]);
  });

  it("reads saved images as a slot map and ignores anything else", () => {
    expect(readTouristsImages({ hero: " https://x/y.jpg ", "plan-day": "", other: 3 })).toEqual({ hero: "https://x/y.jpg" });
    expect(readTouristsImages(["a"])).toEqual({});
    expect(readTouristsImages(null)).toEqual({});
  });
});
