import { describe, expect, it } from "vitest";
import { addBusinessDays, adminEndRefund, businessDaysBetween, yearEndNoticeDue, afterFailedCharge, featureCancelRefund, featureTotal, lockExpired, nextRenewal, periodEnd, planPrice, yearlyCancel } from "./billing";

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
  it("counts business days without weekends or SA public holidays", () => {
    expect(addBusinessDays("2026-12-24", 1)).toBe("2026-12-28"); // skips Christmas, Goodwill and the weekend
    expect(businessDaysBetween("2027-03-19", "2027-03-23")).toBe(1); // 22 Mar is the Monday after Human Rights Day on a Sunday
  });
  it("sends the year-end email once, 40 to 45 business days before the year ends", () => {
    expect(yearEndNoticeDue("2027-12-13", "2027-10-01", null)).toBe(false);
    const due = "2027-10-11";
    expect(businessDaysBetween(due, "2027-12-13")).toBeLessThanOrEqual(45);
    expect(yearEndNoticeDue("2027-12-13", due, null)).toBe(true);
    expect(yearEndNoticeDue("2027-12-13", due, "2027-10-10T04:00:00Z")).toBe(false);
    expect(yearEndNoticeDue("2027-12-13", "2027-11-20", null)).toBe(false);
  });
  it("yearly early cancel: access to the later of month end or 20 business days, refund full months after", () => {
    // Cancel on day 2 of month 1: 20 business days lands in month 2, so months 3 to 12 are refunded.
    expect(yearlyCancel(299000, "2026-12-14", 14, "2026-12-15")).toEqual({ accessEnds: "2027-01-15", unusedMonths: 10, refundCents: 249166 });
    // Cancel early in a month whose end is later than 20 business days: access to month end.
    expect(yearlyCancel(299000, "2027-07-01", 1, "2027-07-01")).toMatchObject({ accessEnds: "2027-07-31", unusedMonths: 11 });
  });
  it("ending a plan yourself refunds yearly unused full months minus one, monthly nothing", () => {
    expect(adminEndRefund("year", 299000, "2026-12-14", 14, "2026-12-20")).toEqual({ refundMonths: 10, refundCents: 249166 });
    expect(adminEndRefund("year", 299000, "2026-12-14", 14, "2027-11-20").refundMonths).toBe(0);
    expect(adminEndRefund("month", 29900, "2026-12-14", 14, "2026-12-20").refundCents).toBe(0);
  });
  it("refunds only the featuring weeks that have not started", () => {
    expect(featureCancelRefund("2026-12-21", 3, "2026-12-15")).toEqual({ refundCents: 75000, keptWeeks: 0 });
    expect(featureCancelRefund("2026-12-21", 3, "2026-12-23")).toEqual({ refundCents: 50000, keptWeeks: 1 });
    expect(featureCancelRefund("2026-12-21", 3, "2027-01-04")).toEqual({ refundCents: 0, keptWeeks: 3 });
  });
});
