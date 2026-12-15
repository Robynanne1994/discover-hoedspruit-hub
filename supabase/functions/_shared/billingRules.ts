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

/** South African public holidays for a year, as YYYY-MM-DD (Sunday holidays move to Monday). */
export const saHolidays = (year: number) => {
  const a = year % 19, b = Math.floor(year / 100), c = year % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const easter = fmt(year, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
  const days = ["01-01", "03-21", "04-27", "05-01", "06-16", "08-09", "09-24", "12-16", "12-25", "12-26"].map((x) => `${year}-${x}`);
  days.push(addDays(easter, -2), addDays(easter, 1));
  const out = new Set(days);
  for (const x of days) if (weekday(x) === 0) out.add(addDays(x, 1));
  return out;
};
const weekday = (date: string) => { const { y, m, day } = parse(date); return new Date(Date.UTC(y, m - 1, day)).getUTCDay(); };
export const isBusinessDay = (date: string) => { const w = weekday(date); return w !== 0 && w !== 6 && !saHolidays(Number(date.slice(0, 4))).has(date); };
/** The date `n` business days after `date`. */
export const addBusinessDays = (date: string, n: number) => {
  let d = date;
  for (let left = n; left > 0;) { d = addDays(d, 1); if (isBusinessDay(d)) left--; }
  return d;
};
/** Business days after `from` up to and including `to`. */
export const businessDaysBetween = (from: string, to: string) => {
  let n = 0;
  for (let d = addDays(from, 1); d <= to; d = addDays(d, 1)) if (isBusinessDay(d)) n++;
  return n;
};

export const YEAR_NOTICE_MAX_BD = 45;
export const YEAR_NOTICE_MIN_BD = 40;
export const CANCEL_NOTICE_BD = 20;
/** Year-end email: once, from 45 business days before the year ends, never later than 40. */
export const yearEndNoticeDue = (periodEnd: string, today: string, sentAt: string | null) => {
  if (sentAt) return false;
  const left = businessDaysBetween(today, periodEnd);
  return left <= YEAR_NOTICE_MAX_BD && left >= YEAR_NOTICE_MIN_BD;
};

/** Plan months started by `date` (at least 1, at most 12). */
const monthsStarted = (periodStart: string, anchorDay: number, date: string) => {
  let used = 1;
  while (used < 12 && addMonths(periodStart, used, anchorDay) <= date) used += 1;
  return used;
};

/** Cancelling a yearly plan early: access to the later of this plan month's end or 20 business days, refund every full month after. */
export const yearlyCancel = (amountCents: number, periodStart: string, anchorDay: number, today: string) => {
  const monthEnd = addDays(addMonths(periodStart, monthsStarted(periodStart, anchorDay, today), anchorDay), -1);
  const yearEnd = addDays(addMonths(periodStart, 12, anchorDay), -1);
  const notice = addBusinessDays(today, CANCEL_NOTICE_BD);
  let accessEnds = notice > monthEnd ? notice : monthEnd;
  if (accessEnds > yearEnd) accessEnds = yearEnd;
  const unused = 12 - monthsStarted(periodStart, anchorDay, accessEnds);
  return { accessEnds, unusedMonths: unused, refundCents: Math.floor((amountCents * unused) / 12) };
};

/** You end a plan for a false claim or broken guidelines: yearly refunds unused full months minus one; monthly nothing. */
export const adminEndRefund = (interval: PlanInterval, amountCents: number, periodStart: string, anchorDay: number, today: string) => {
  if (interval !== "year") return { refundMonths: 0, refundCents: 0 };
  const months = Math.max(0, 12 - monthsStarted(periodStart, anchorDay, today) - 1);
  return { refundMonths: months, refundCents: Math.floor((amountCents * months) / 12) };
};

/** Cancelling featuring: full refund before it starts, otherwise only weeks that have not started. */
export const featureCancelRefund = (start: string, weeks: number, today: string) => {
  if (today < start) return { refundCents: featureTotal(weeks), keptWeeks: 0 };
  const started = Math.floor(daysBetween(start, today) / 7) + 1;
  if (started >= weeks) return { refundCents: 0, keptWeeks: weeks };
  return { refundCents: featureTotal(weeks - started), keptWeeks: started };
};
