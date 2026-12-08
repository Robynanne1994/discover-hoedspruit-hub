// Email codes that prove a claimant controls one of a listing's own addresses.
//
// Separate from account-email on purpose: its own table (listing_claim_codes,
// service-role only), its own email, and its own caps. The browser never sees
// a full listing address; it picks one by position and gets back a masked form.
//
// Every response is HTTP 200 with { ok } or { error: { code, message } }.
import { createClient } from "npm:@supabase/supabase-js@2";
import { deliverEmail } from "../_shared/emailSender.ts";

const TTL_MINUTES = 10;
const CODE_LENGTH = 6;
const MAX_ATTEMPTS = 6;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_CODES_PER_CLAIM = 5;
const MAX_LISTINGS_PER_DAY = 5;
const PURPOSE = "listing_claim";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

function ok(body: Record<string, unknown> = {}): Response {
  return new Response(JSON.stringify({ ok: true, ...body }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}
function fail(code: string, message: string): Response {
  return new Response(JSON.stringify({ ok: false, error: { code, message } }), {
    status: 200,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function generateCode(): string {
  const max = 10 ** CODE_LENGTH;
  const limit = Math.floor(0xffffffff / max) * max;
  const buffer = new Uint32Array(1);
  let value: number;
  do {
    crypto.getRandomValues(buffer);
    value = buffer[0];
  } while (value >= limit);
  return String(value % max).padStart(CODE_LENGTH, "0");
}

async function hashCode(code: string, email: string): Promise<string> {
  const pepper =
    Deno.env.get("VERIFICATION_CODE_PEPPER") || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const data = new TextEncoder().encode(`${PURPOSE}:${email}:${code}:${pepper}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function esc(v: string): string {
  return v.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split("@");
  if (!domain) return "***";
  return `${local.slice(0, 1)}***@${domain}`;
}

/** The listing's own addresses, in display order, de-duplicated. */
function listingEmails(listing: { email: string | null; additional_emails: string[] | null }): string[] {
  const all = [listing.email, ...(listing.additional_emails ?? [])]
    .map((e) => (e ?? "").trim().toLowerCase())
    .filter((e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e));
  return [...new Set(all)];
}

function renderEmail(listingName: string, code: string) {
  const subject = "Your Hello Hoedspruit listing claim code";
  const text = [
    "Hello,",
    "",
    `Someone asked to claim the listing ${listingName} on Hello Hoedspruit and chose this email address to confirm it.`,
    "",
    "Your code is:",
    "",
    code,
    "",
    `It expires in ${TTL_MINUTES} minutes.`,
    "",
    "If this was not you, you can ignore this email. Nothing will change on the listing.",
    "",
    "Hello Hoedspruit",
  ].join("\n");
  const sans = "'Helvetica Neue',Helvetica,Arial,sans-serif";
  const html = `<!doctype html><html><body style="margin:0;background:#E6E0CC;font-family:${sans};color:#2B2420">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:32px 16px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:#FFFFFF;border-radius:16px;padding:32px">
<tr><td style="font-size:15px;line-height:1.6">
<p style="margin:0 0 16px">Hello,</p>
<p style="margin:0 0 16px">Someone asked to claim the listing <strong>${esc(listingName)}</strong> on Hello Hoedspruit and chose this email address to confirm it.</p>
<p style="margin:0 0 8px">Your code is:</p>
<p style="margin:0 0 16px;background:#F6F1E4;border-radius:12px;padding:16px;text-align:center;font-size:28px;font-weight:700;letter-spacing:6px;color:#1A1A1A">${esc(code)}</p>
<p style="margin:0 0 16px">It expires in ${TTL_MINUTES} minutes.</p>
<p style="margin:0 0 16px;color:#6B6A5E">If this was not you, you can ignore this email. Nothing will change on the listing.</p>
<p style="margin:0">Hello Hoedspruit</p>
</td></tr></table></td></tr></table></body></html>`;
  return { subject, html, text };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const url = Deno.env.get("SUPABASE_URL")!;
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const authHeader = req.headers.get("Authorization") ?? "";
    if (!authHeader.startsWith("Bearer ")) return fail("unauthorized", "Please sign in first.");

    const asUser = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
    const { data: userData, error: userError } = await asUser.auth.getUser(authHeader.slice(7));
    if (userError || !userData?.user) return fail("unauthorized", "Please sign in first.");
    const userId = userData.user.id;

    const { data: allowed } = await asUser.rpc("business_access_allowed");
    if (allowed !== true) return fail("unauthorized", "This is not available.");

    const admin = createClient(url, serviceKey);
    const body = await req.json().catch(() => ({}));
    const action = body?.action;
    const claimId = typeof body?.claim_id === "string" ? body.claim_id : "";
    if (!claimId) return fail("bad_request", "Missing claim.");

    const { data: claim } = await admin
      .from("claim_requests")
      .select("id, user_id, listing_id, status, email_verified")
      .eq("id", claimId)
      .maybeSingle();
    if (!claim || claim.user_id !== userId) return fail("bad_request", "Claim not found.");
    if (!["draft", "changes_requested"].includes(claim.status)) {
      return fail("bad_request", "This claim can no longer be changed.");
    }

    const { data: listing } = await admin
      .from("listings")
      .select("id, title, email, additional_emails")
      .eq("id", claim.listing_id)
      .maybeSingle();
    if (!listing) return fail("bad_request", "Listing not found.");
    const emails = listingEmails(listing);

    if (action === "options") {
      return ok({ emails: emails.map(maskEmail) });
    }

    if (action === "send") {
      const index = Number(body?.email_index);
      if (!Number.isInteger(index) || index < 0 || index >= emails.length) {
        return fail("bad_request", "Please pick one of the listing's email addresses.");
      }
      const email = emails[index];

      const { data: claimCodes } = await admin
        .from("listing_claim_codes")
        .select("id, last_sent_at, consumed_at, expires_at")
        .eq("claim_id", claimId)
        .order("created_at", { ascending: false });
      const codes = claimCodes ?? [];
      if (codes.length >= MAX_CODES_PER_CLAIM) {
        return fail("rate_limited", "You've asked for the most codes this claim allows. Please upload a document instead.");
      }
      const latest = codes[0];
      if (latest) {
        const since = (Date.now() - new Date(latest.last_sent_at).getTime()) / 1000;
        if (since < RESEND_COOLDOWN_SECONDS) {
          return fail("rate_limited", `Please wait ${Math.ceil(RESEND_COOLDOWN_SECONDS - since)} seconds before asking again.`);
        }
      }

      // Distinct listings this user asked codes for in the last 24 hours.
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
      const { data: recent } = await admin
        .from("listing_claim_codes")
        .select("claim_id")
        .eq("user_id", userId)
        .gte("created_at", dayAgo);
      const recentClaimIds = [...new Set((recent ?? []).map((r) => r.claim_id))];
      let listingIds = new Set<string>();
      if (recentClaimIds.length) {
        const { data: recentClaims } = await admin
          .from("claim_requests").select("listing_id").in("id", recentClaimIds);
        listingIds = new Set((recentClaims ?? []).map((c) => c.listing_id));
      }
      if (!listingIds.has(claim.listing_id) && listingIds.size >= MAX_LISTINGS_PER_DAY) {
        return fail("rate_limited", "You've asked for codes on the most listings allowed in a day. Please try again tomorrow.");
      }

      await admin.from("listing_claim_codes")
        .update({ consumed_at: new Date().toISOString() })
        .eq("claim_id", claimId).is("consumed_at", null);

      const code = generateCode();
      const { data: inserted, error: insertError } = await admin
        .from("listing_claim_codes")
        .insert({
          claim_id: claimId,
          user_id: userId,
          email,
          code_hash: await hashCode(code, email),
          expires_at: new Date(Date.now() + TTL_MINUTES * 60 * 1000).toISOString(),
        })
        .select("id").single();
      if (insertError || !inserted) {
        console.error("Could not store claim code", insertError);
        return fail("server_error", "We couldn't send a code just now. Please try again.");
      }

      const rendered = renderEmail(listing.title, code);
      const outcome = await deliverEmail({ to: email, ...rendered, label: "listing_claim_code" }, admin);
      if (!outcome.ok) {
        await admin.from("listing_claim_codes").delete().eq("id", inserted.id);
        return fail("send_failed", outcome.message);
      }
      return ok({ email: maskEmail(email), expiresInMinutes: TTL_MINUTES });
    }

    if (action === "verify") {
      const digits = String(body?.code ?? "").replace(/\D/g, "");
      if (digits.length !== CODE_LENGTH) return fail("invalid_code", "Please enter the 6-digit code.");

      const { data: pending } = await admin
        .from("listing_claim_codes")
        .select("id, email, code_hash, attempts, expires_at")
        .eq("claim_id", claimId).is("consumed_at", null)
        .order("created_at", { ascending: false }).limit(1).maybeSingle();
      if (!pending) return fail("no_pending_code", "Please ask for a new code.");
      if (new Date(pending.expires_at).getTime() <= Date.now()) {
        return fail("code_expired", "That code has expired. Please ask for a new one.");
      }
      if (pending.attempts >= MAX_ATTEMPTS) {
        return fail("code_expired", "Too many tries. Please ask for a new code.");
      }
      const submitted = await hashCode(digits, pending.email);
      if (!timingSafeEqual(submitted, pending.code_hash)) {
        await admin.from("listing_claim_codes").update({ attempts: pending.attempts + 1 }).eq("id", pending.id);
        const left = MAX_ATTEMPTS - (pending.attempts + 1);
        return fail("invalid_code", left > 0 ? `That code is not right. ${left} tries left.` : "Too many tries. Please ask for a new code.");
      }
      await admin.from("listing_claim_codes").update({ consumed_at: new Date().toISOString() }).eq("id", pending.id);
      await admin.from("claim_requests").update({ email_verified: true }).eq("id", claimId);
      return ok({ verified: true });
    }

    return fail("bad_request", "Unknown action.");
  } catch (err) {
    console.error("listing-claim-code failed", err);
    return fail("server_error", "Something went wrong. Please try again.");
  }
});
