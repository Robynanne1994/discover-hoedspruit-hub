import { describe, it, expect } from "vitest";
import { inPastWindow, specialEndedAt } from "./savedPastWindow";
const now = new Date("2026-12-01T12:00:00Z");
const ms = (s: string) => new Date(s).getTime();
describe("saved past window", () => {
  it("keeps events that ended within 3 months", () => {
    expect(inPastWindow(ms("2026-10-01"), now)).toBe(true);
    expect(inPastWindow(ms("2026-08-01"), now)).toBe(false);
    expect(inPastWindow(ms("2026-12-05"), now)).toBe(false);
  });
  it("dates a deal by Valid Until, else by when it was switched off", () => {
    expect(specialEndedAt({ valid_until: "2026-11-01", is_active: true }, now)).toBe(ms("2026-11-01"));
    expect(specialEndedAt({ valid_until: null, is_active: true }, now)).toBeNull();
    expect(specialEndedAt({ valid_until: null, is_active: false, deactivated_at: "2026-11-20" }, now)).toBe(ms("2026-11-20"));
  });
});
