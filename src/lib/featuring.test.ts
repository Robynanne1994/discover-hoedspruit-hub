import { describe, expect, it } from "vitest";
import { applyPaidFeatures, featurePrice, nextFreeStart, nextMonday, paymentLine, runBookable, weekRangeLabel, type FeatureWeek } from "./featuring";

const w = (week_start: string, free: number, after_end = false): FeatureWeek => ({ week_start, booked: 10 - free, free, after_end });

describe("featuring", () => {
  it("earliest start is next Monday, never the current week", () => {
    expect(nextMonday("2026-12-10")).toBe("2026-12-14"); // Thursday
    expect(nextMonday("2026-12-14")).toBe("2026-12-21"); // Monday itself
    expect(nextMonday("2026-12-13")).toBe("2026-12-14"); // Sunday
  });
  it("charges R250 per week", () => {
    expect(featurePrice(1)).toBe("R250");
    expect(featurePrice(3)).toBe("R750");
  });
  it("labels Monday to Sunday weeks", () => {
    expect(weekRangeLabel("2026-12-14")).toBe("14 to 20 December 2026");
    expect(weekRangeLabel("2026-12-28")).toBe("28 December 2026 to 3 January 2027");
  });
  it("offers the next free week when a week is full or after the item ends", () => {
    const weeks = [w("2026-12-14", 0), w("2026-12-21", 3), w("2026-12-28", 2), w("2027-01-04", 5, true)];
    expect(runBookable(weeks, "2026-12-14", 1)).toBe(false);
    expect(nextFreeStart(weeks, "2026-12-14", 1)).toBe("2026-12-21");
    expect(nextFreeStart(weeks, "2026-12-14", 2)).toBe("2026-12-21");
    expect(nextFreeStart(weeks, "2026-12-14", 3)).toBeNull();
  });
  it("shows awaiting payment until resolved", () => {
    expect(paymentLine("pending", 50000)).toBe("R500 · Awaiting payment");
    expect(paymentLine("rejected", 25000)).toBe("R250 · Not charged");
  });
  it("leaves order untouched when nothing is paid-featured", () => {
    const rows = [{ id: "a", is_featured: true }, { id: "b", is_featured: true }, { id: "c", is_featured: true }, { id: "d" }];
    expect(applyPaidFeatures(rows, []).map((r) => r.id)).toEqual(["a", "b", "c", "d"]);
  });
  it("puts up to 2 manual picks on top, then paid items, then the rest", () => {
    const rows = [{ id: "a", is_featured: true }, { id: "b", is_featured: true }, { id: "c", is_featured: true }, { id: "d" }, { id: "e" }];
    expect(applyPaidFeatures(rows, ["e", "d"]).map((r) => r.id)).toEqual(["a", "b", "e", "d", "c"]);
  });
});

import { paidFeaturedRail } from "./featuring";
describe("paidFeaturedRail", () => {
  const rows = [{ id: "a", is_featured: true }, { id: "b", is_featured: true }, { id: "c", is_featured: true }, { id: "d" }];
  it("is every manual pick when nothing is paid", () => {
    expect(paidFeaturedRail(rows, []).map((r) => r.id)).toEqual(["a", "b", "c"]);
  });
  it("is up to 2 manual picks then the paid items", () => {
    expect(paidFeaturedRail(rows, ["d"]).map((r) => r.id)).toEqual(["a", "b", "d"]);
  });
});
