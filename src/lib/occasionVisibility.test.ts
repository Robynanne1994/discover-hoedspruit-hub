import { describe, expect, it } from "vitest";
import { isOccasionActive, isPastOccasion, occasionToday } from "./occasionVisibility";

describe("occasion visibility", () => {
  it("uses the Johannesburg calendar date", () => {
    expect(occasionToday(new Date("2026-12-09T10:52:00Z"))).toBe("2026-12-09");
    expect(occasionToday(new Date("2026-12-09T21:59:59Z"))).toBe("2026-12-09");
    expect(occasionToday(new Date("2026-12-09T22:00:00Z"))).toBe("2026-12-10");
  });

  it("moves an occasion to Past only after its Show Until date", () => {
    expect(isPastOccasion({ show_until: "2026-12-08" }, "2026-12-09")).toBe(true);
    expect(isPastOccasion({ show_until: "2026-12-09" }, "2026-12-09")).toBe(false);
    expect(isPastOccasion({ show_until: "2026-12-10" }, "2026-12-09")).toBe(false);
  });

  it("makes a past occasion inactive even when its stored Active flag is true", () => {
    expect(isOccasionActive({ show_until: "2026-12-08", is_active: true }, "2026-12-09")).toBe(false);
  });

  it("keeps an occasion upcoming through its Show Until date when Active is on", () => {
    expect(isOccasionActive({ show_until: "2026-12-09", is_active: true }, "2026-12-09")).toBe(true);
  });

  it("keeps undated and deliberately inactive occasions in Upcoming, not Past", () => {
    expect(isPastOccasion({ show_until: null, is_active: false }, "2026-12-09")).toBe(false);
    expect(isOccasionActive({ show_until: null, is_active: false }, "2026-12-09")).toBe(false);
  });
});
