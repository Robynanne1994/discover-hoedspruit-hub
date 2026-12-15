import { FunctionsHttpError } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Subscription = {
  id: string; listing_id: string; tier: "first" | "extra"; plan_interval: "month" | "year"; amount_cents: number;
  status: "awaiting_payment" | "active" | "past_due" | "locked" | "cancelling" | "cancelled" | "ended";
  current_period_start: string | null; current_period_end: string | null; next_charge_on: string | null;
  retry_count: number; locked_on: string | null; card_brand: string | null; card_last4: string | null; created_at: string;
  renew_yearly?: boolean; end_reason?: string | null; anchor_day?: number | null;
};
export type Payment = {
  id: string; kind: string; description: string; amount_cents: number; refunded_cents: number; refund_pending_cents: number;
  status: string; reference: string; paid_at: string | null; created_at: string; listing_id: string | null; owner_id: string;
  subscription_id: string | null; failure_reason: string | null; period_start: string | null; period_end: string | null;
};

const johannesburgToday = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Johannesburg" }).format(new Date());

/** Same rule as the backend's portal_plan_ok. */
export const planAllowsPortal = (s: Pick<Subscription, "status" | "current_period_end"> | null | undefined, today = johannesburgToday()) =>
  !!s && (s.status === "active" || s.status === "past_due" || (s.status === "cancelling" && (!s.current_period_end || s.current_period_end >= today)));

export const OPEN_STATUSES = ["awaiting_payment", "active", "past_due", "locked", "cancelling"];

export async function callPortal<T = Record<string, unknown>>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke("paystack-portal", { body });
  if (error) {
    let msg = "That did not work. Please try again.";
    if (error instanceof FunctionsHttpError) {
      try { const j = await error.context.json(); if (typeof j?.error === "string") msg = j.error; } catch { /* keep default */ }
    }
    throw new Error(msg);
  }
  return data as T;
}

/** Start a Paystack checkout and send the browser there. */
export async function payWithPaystack(body: Record<string, unknown>) {
  const r = await callPortal<{ authorization_url: string }>({ ...body, origin: window.location.origin });
  window.location.assign(r.authorization_url);
}

export const PLAN_STATUS_LABEL: Record<Subscription["status"], string> = {
  awaiting_payment: "Not paid yet", active: "Active", past_due: "Payment overdue", locked: "Locked",
  cancelling: "Cancelled, active until end of period", cancelled: "Cancelled", ended: "Ended",
};
export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: "Not completed", paid: "Paid", failed: "Failed", refunded: "Refunded", partly_refunded: "Partly refunded",
};
export const longDate = (d: string | null) => d
  ? new Date(`${d.slice(0, 10)}T12:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
  : "";
