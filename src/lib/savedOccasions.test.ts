import { describe, it, expect } from "vitest";
import { isOccasionOver, savedOccasionBar } from "./savedOccasions";

const TODAY = "2026-12-09";

describe("isOccasionOver", () => {
  it("is over only after the last day", () => {
    expect(isOccasionOver({ start_date: "2026-12-25" }, "2026-12-25")).toBe(false);
    expect(isOccasionOver({ start_date: "2026-12-25" }, "2026-12-26")).toBe(true);
    expect(isOccasionOver({ start_date: "2026-12-24", end_date: "2026-12-26" }, "2026-12-26")).toBe(false);
  });
});

describe("savedOccasionBar", () => {
  it("counts days for a single-day occasion", () => {
    expect(savedOccasionBar({ start_date: "2026-12-14" }, TODAY)).toEqual({
      head: "This Monday",
      detail: null,
    });
    expect(savedOccasionBar({ start_date: "2026-12-10" }, TODAY)).toEqual({
      head: "Tomorrow",
      detail: null,
    });
    expect(savedOccasionBar({ start_date: "2026-12-12" }, TODAY)).toEqual({
      head: "This Saturday",
      detail: null,
    });
  });

  it("says Today on the day itself", () => {
    expect(savedOccasionBar({ start_date: "2026-12-09" }, TODAY)).toEqual({
      head: "Today",
      detail: null,
    });
  });

  it("names the last day of a multi-day run", () => {
    expect(savedOccasionBar({ start_date: "2026-12-08", end_date: "2026-12-26" }, TODAY)).toEqual({
      head: "Now",
      detail: "Until 26 Dec",
    });
    expect(savedOccasionBar({ start_date: "2026-12-24", end_date: "2026-12-26" }, TODAY)).toEqual({
      head: "In 15 Days",
      detail: "Until 26 Dec",
    });
  });

  it("gives no strip once the last day has gone by", () => {
    expect(savedOccasionBar({ start_date: "2026-12-01", end_date: "2026-12-08" }, TODAY)).toBeNull();
    expect(savedOccasionBar({ date: "2026-12-08" }, TODAY)).toBeNull();
  });

  it("falls back to the plain date column", () => {
    expect(savedOccasionBar({ date: "2026-12-19" }, TODAY)).toEqual({ head: "In 10 Days", detail: null });
  });
});
