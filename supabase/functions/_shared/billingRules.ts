// Pure billing rules shared by the payment functions and the app (src/lib/billing.ts).
export type PlanTier = "first" | "extra";
export type PlanInterval = "month" | "year";

export const PLAN_PRICES: Record<PlanInterval, Record<PlanTier, number>> = {
  month: { first: 29900, extra: 19900 },
  year: { first: 299000, extra: 199000 },
};
export const POST_CENTS = 5000;
export const FEATURE_WEEK_CENTS = 25000;
export const CARD_CHECK_CENTS = 100;
export const RETRY_DAYS = 7;
export const LOCK_END_DAYS = 90;

export const planPrice = (tier: PlanTier, interval: PlanInterval) => PLAN_PRICES[interval][tier];
export const featureTotal = (weeks: number) => FEATURE_WEEK_CENTS * weeks;

export const formatRand = (cents: number) => {
  const r = cents / 100;
  return "R" + (Number.isInteger(r) ? r.toLocaleString("en-ZA").replace(/\u00a0|\s/g, ",") : r.toFixed(2));
};

const parse = (d: string) => { const [y, m, day] = d.split("-").map(Number); return { y, m, day }; };
const fmt = (y: number, m: number, d: number) => `${y}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
const daysIn = (y: number, m: number) => new Date(Date.UTC(y, m, 0)).getUTCDate();

/** Add whole months, landing on the anchor day or the last day of a shorter month. */
export const addMonths = (date: string, n: number, anchorDay?: number) => {
  const { y, m, day } = parse(date);
  const total = (y * 12 + (m - 1)) + n;
  const ny = Math.floor(total / 12), nm = (total % 12) + 1;
  return fmt(ny, nm, Math.min(anchorDay ?? day, daysIn(ny, nm)));
};
export const addDays = (date: string, n: number) => {
  const { y, m, day } = parse(date);
  return new Date(Date.UTC(y, m - 1, day + n)).toISOString().slice(0, 10);
};
export const daysBetween = (a: string, b: string) => {
  const pa = parse(a), pb = parse(b);
  return Math.round((Date.UTC(pb.y, pb.m - 1, pb.day) - Date.UTC(pa.y, pa.m - 1, pa.day)) / 86400000);
};

/** Next charge date after a period starting on `start`. */
export const nextRenewal = (start: string, interval: PlanInterval, anchorDay: number) =>
  addMonths(start, interval === "month" ? 1 : 12, anchorDay);
/** Last paid day of a period starting on `start`. */
export const periodEnd = (start: string, interval: PlanInterval, anchorDay: number) =>
  addDays(nextRenewal(start, interval, anchorDay), -1);

/** After a failed charge: failed attempts so far (due day = 1, then one retry a day). */
export const afterFailedCharge = (failedBefore: number) => {
  const failed = failedBefore + 1;
  return { failed, retryNumber: failed - 1, lock: failed >= 1 + RETRY_DAYS };
};
/** A retry is due once a day while overdue. */
export const retryDue = (lastAttempt: string | null, today: string) => !lastAttempt || lastAttempt < today;

/** Locked portals end after more than 90 days. */
export const lockExpired = (lockedOn: string | null, today: string) =>
  !!lockedOn && daysBetween(lockedOn, today) > LOCK_END_DAYS;

/** Cancelling a yearly plan early: access to the end of the current plan month, refund unused full months. */
export const yearlyCancel = (amountCents: number, periodStart: string, anchorDay: number, today: string) => {
  let used = 1;
  while (used < 12 && addMonths(periodStart, used, anchorDay) <= today) used += 1;
  const unused = 12 - used;
  return {
    accessEnds: addDays(addMonths(periodStart, used, anchorDay), -1),
    unusedMonths: unused,
    refundCents: Math.floor((amountCents * unused) / 12),
  };
};

/** Cancelling featuring: full refund before it starts, otherwise only weeks that have not started. */
export const featureCancelRefund = (start: string, weeks: number, today: string) => {
  if (today < start) return { refundCents: featureTotal(weeks), keptWeeks: 0 };
  const started = Math.floor(daysBetween(start, today) / 7) + 1;
  if (started >= weeks) return { refundCents: 0, keptWeeks: weeks };
  return { refundCents: featureTotal(weeks - started), keptWeeks: started };
};
