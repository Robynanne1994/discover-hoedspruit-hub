import { describe, it, expect } from "vitest";
import { isOccasionOver } from "./savedOccasions";

describe("isOccasionOver", () => {
  it("is over only after the last day", () => {
    expect(isOccasionOver({ start_date: "2026-12-25" }, "2026-12-25")).toBe(false);
    expect(isOccasionOver({ start_date: "2026-12-25" }, "2026-12-26")).toBe(true);
    expect(isOccasionOver({ start_date: "2026-12-24", end_date: "2026-12-26" }, "2026-12-26")).toBe(false);
  });
});
