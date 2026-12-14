import { describe, expect, it } from "vitest";
import { afterFailedCharge, featureCancelRefund, featureTotal, lockExpired, nextRenewal, periodEnd, planPrice, yearlyCancel } from "./billing";

describe("billing rules", () => {
  it("prices the first and extra listings", () => {
    expect(planPrice("first", "month")).toBe(29900);
    expect(planPrice("first", "year")).toBe(299000);
    expect(planPrice("extra", "month")).toBe(19900);
    expect(planPrice("extra", "year")).toBe(199000);
  });
  it("charges R250 a week for featuring", () => expect(featureTotal(3)).toBe(75000));
  it("renews monthly on the day they paid, clamped to short months", () => {
    expect(nextRenewal("2026-12-14", "month", 14)).toBe("2027-01-14");
    expect(nextRenewal("2027-01-31", "month", 31)).toBe("2027-02-28");
    expect(nextRenewal("2027-02-28", "month", 31)).toBe("2027-03-31");
    expect(periodEnd("2026-12-14", "year", 14)).toBe("2027-12-13");
  });
  it("retries for 7 days, then locks", () => {
    expect(afterFailedCharge(0)).toEqual({ failed: 1, retryNumber: 0, lock: false });
    expect(afterFailedCharge(6).lock).toBe(false);
    expect(afterFailedCharge(7)).toEqual({ failed: 8, retryNumber: 7, lock: true });
  });
  it("ends a portal locked for more than 90 days", () => {
    expect(lockExpired("2027-01-01", "2027-04-01")).toBe(false);
    expect(lockExpired("2027-01-01", "2027-04-02")).toBe(true);
  });
  it("refunds unused full months of a yearly plan", () => {
    expect(yearlyCancel(299000, "2026-12-14", 14, "2026-12-20")).toEqual({ accessEnds: "2027-01-13", unusedMonths: 11, refundCents: 274083 });
    expect(yearlyCancel(299000, "2026-12-14", 14, "2027-03-14").unusedMonths).toBe(8);
  });
  it("refunds only the featuring weeks that have not started", () => {
    expect(featureCancelRefund("2026-12-21", 3, "2026-12-15")).toEqual({ refundCents: 75000, keptWeeks: 0 });
    expect(featureCancelRefund("2026-12-21", 3, "2026-12-23")).toEqual({ refundCents: 50000, keptWeeks: 1 });
    expect(featureCancelRefund("2026-12-21", 3, "2027-01-04")).toEqual({ refundCents: 0, keptWeeks: 3 });
  });
});
