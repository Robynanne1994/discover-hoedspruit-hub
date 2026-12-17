import { describe, expect, it } from "vitest";
import { isListingVerified, verifiedAnswer, type VerifiedInput } from "./listingVerified";

const today = "2026-12-17";
const base: VerifiedInput = { featuresEnabled: true, hasManager: true, status: "active", periodEnd: "2027-01-13", today };
const verified = (over: Partial<VerifiedInput>) => isListingVerified({ ...base, ...over });

describe("Verified badge rule", () => {
  it("shows for an approved claim with an active plan inside its paid period", () => {
    expect(verified({})).toBe(true);
  });
  it("shows for a cancelling plan until the paid period ends", () => {
    expect(verified({ status: "cancelling" })).toBe(true);
    expect(verified({ status: "cancelling", periodEnd: "2026-12-16" })).toBe(false);
  });
  it("counts the last paid day and drops the day after", () => {
    expect(verified({ periodEnd: today })).toBe(true);
    expect(verified({ periodEnd: "2026-12-16" })).toBe(false);
  });
  it.each(["awaiting_payment", "past_due", "locked", "cancelled", "ended"])("never shows for a %s plan", (status) => {
    expect(verified({ status })).toBe(false);
  });
  it("never shows without an approved claim or without a plan", () => {
    expect(verified({ hasManager: false })).toBe(false);
    expect(verified({ status: null })).toBe(false);
    expect(verified({ periodEnd: null })).toBe(false);
  });
  it("never shows while business features are switched off", () => {
    expect(verified({ featuresEnabled: false })).toBe(false);
    expect(verified({ featuresEnabled: false, status: "cancelling" })).toBe(false);
  });
  it("only an explicit yes from the backend counts", () => {
    expect(verifiedAnswer(true, null)).toBe(true);
    expect(verifiedAnswer(false, null)).toBe(false);
    expect(verifiedAnswer(null, null)).toBe(false);
    expect(verifiedAnswer(true, { message: "failed" })).toBe(false);
  });
});
