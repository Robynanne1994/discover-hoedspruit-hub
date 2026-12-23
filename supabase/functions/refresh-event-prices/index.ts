// Daily exchange rates for event prices.
//
// Fetches rand rates for USD, GBP, EUR and CHF from Frankfurter (free, no key),
// saves them, then lets the database recalculate the price text of current and
// upcoming foreign-currency events. If anything about the fetch looks wrong the
// saved rates and prices are left exactly as they are.
//
// Called by the daily schedule, or by a signed-in admin.

import { createClient } from "npm:@supabase/supabase-js@2";
import type { SupabaseClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { authenticateCronRequest } from "../_shared/cron-auth.ts";

type Admin = SupabaseClient<any, "public", "public", any, any>;

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY")!;

const CURRENCIES = ["USD", "GBP", "EUR", "CHF"] as const;
const RATES_URL = `https://api.frankfurter.dev/v1/latest?base=ZAR&symbols=${CURRENCIES.join(",")}`;
// A rate that moves more than this against the saved one in a day is treated as a bad reading.
const MAX_DAILY_MOVE = 0.25;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

async function isAdmin(req: Request): Promise<boolean> {
  const token = (req.headers.get("Authorization") ?? "").replace("Bearer ", "").trim();
  if (!token || token === ANON_KEY) return false;
  const client = createClient(SUPABASE_URL, ANON_KEY, { global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data, error } = await client.auth.getClaims(token);
  const userId = data?.claims?.sub;
  if (error || !userId) return false;
  const admin: Admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  const { data: ok } = await admin.rpc("has_role", { _user_id: userId, _role: "admin" });
  return ok === true;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") return json({ error: "Method not allowed" }, 405);

  const cronFailure = authenticateCronRequest(req);
  if (cronFailure && !(await isAdmin(req))) return json({ error: "Unauthorized" }, 401);

  const admin: Admin = createClient(SUPABASE_URL, SERVICE_ROLE_KEY);
  const keep = (reason: string) => {
    console.error(`Rates not updated: ${reason}`);
    return json({ updated: false, reason });
  };

  let payload: { date?: string; rates?: Record<string, unknown> };
  try {
    const res = await fetch(RATES_URL, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) return keep(`rate service answered ${res.status}`);
    payload = await res.json();
  } catch (e) {
    return keep(`rate service did not respond (${e instanceof Error ? e.message : "unknown"})`);
  }

  const rateDate = typeof payload?.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(payload.date) ? payload.date : null;
  if (!rateDate) return keep("no rate date");

  const { data: saved, error: savedError } = await admin.from("event_exchange_rates").select("currency, zar_per_unit");
  if (savedError) return keep(savedError.message);
  const savedBy = new Map((saved ?? []).map((r: any) => [r.currency as string, Number(r.zar_per_unit)]));

  const rows: { currency: string; zar_per_unit: number; rate_date: string; fetched_at: string }[] = [];
  const fetchedAt = new Date().toISOString();
  for (const currency of CURRENCIES) {
    // The service quotes foreign units per rand; prices need rand per foreign unit.
    const perRand = Number(payload?.rates?.[currency]);
    if (!Number.isFinite(perRand) || perRand <= 0) return keep(`no usable ${currency} rate`);
    const zarPerUnit = Math.round((1 / perRand) * 1e6) / 1e6;
    const previous = savedBy.get(currency);
    if (previous && Math.abs(zarPerUnit - previous) / previous > MAX_DAILY_MOVE) {
      return keep(`${currency} moved too far from the saved rate`);
    }
    rows.push({ currency, zar_per_unit: zarPerUnit, rate_date: rateDate, fetched_at: fetchedAt });
  }

  const { error: saveError } = await admin.from("event_exchange_rates").upsert(rows, { onConflict: "currency" });
  if (saveError) return keep(saveError.message);

  const { data: changed, error: refreshError } = await admin.rpc("refresh_foreign_event_prices");
  if (refreshError) {
    console.error(`Rates saved but prices not refreshed: ${refreshError.message}`);
    return json({ updated: true, rate_date: rateDate, events_changed: 0, error: refreshError.message }, 500);
  }
  return json({ updated: true, rate_date: rateDate, events_changed: changed ?? 0 });
});
