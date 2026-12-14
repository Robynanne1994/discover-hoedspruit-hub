import { createClient, type SupabaseClient } from 'npm:@supabase/supabase-js@2'
import * as R from './billingRules.ts'

export const APP_URL = 'https://app.hellohoedspruit.co'
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SERVICE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

export const admin = () => createClient(SUPABASE_URL, SERVICE_KEY)
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Johannesburg' }).format(new Date())

export class PaystackError extends Error {
  constructor(readonly status: number, message: string) { super(message) }
}

export async function ps(path: string, init: { method?: string; body?: unknown } = {}) {
  const key = Deno.env.get('PAYSTACK_SECRET_KEY')
  if (!key) throw new PaystackError(503, 'Payments are not set up yet')
  const res = await fetch(`https://api.paystack.co/${path}`, {
    method: init.method ?? 'GET',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    ...(init.body ? { body: JSON.stringify(init.body) } : {}),
  })
  const payload = await res.json().catch(() => null)
  if (!res.ok || !payload?.status) {
    console.error(`Paystack ${path} failed [${res.status}]: ${JSON.stringify(payload)}`)
    throw new PaystackError(res.status, payload?.message ?? 'Paystack request failed')
  }
  return payload.data
}

export async function verifySignature(raw: string, signature: string | null) {
  const key = Deno.env.get('PAYSTACK_SECRET_KEY')
  if (!key || !signature) return false
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(key), { name: 'HMAC', hash: 'SHA-512' }, false, ['sign'])
  const sig = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(raw)))
  const hex = Array.from(sig).map((b) => b.toString(16).padStart(2, '0')).join('')
  if (hex.length !== signature.length) return false
  let diff = 0
  for (let i = 0; i < hex.length; i++) diff |= hex.charCodeAt(i) ^ signature.charCodeAt(i)
  return diff === 0
}

async function contact(sb: SupabaseClient, ownerId: string, listingId: string | null) {
  const { data: u } = await sb.auth.admin.getUserById(ownerId)
  let name: string | undefined
  if (listingId) {
    const { data: l } = await sb.from('listings').select('title').eq('id', listingId).maybeSingle()
    name = l?.title ?? undefined
  }
  return { email: u?.user?.email ?? null, name }
}

export async function sendEmail(sb: SupabaseClient, template: string, ownerId: string, listingId: string | null, key: string, data: Record<string, unknown>) {
  try {
    const c = await contact(sb, ownerId, listingId)
    if (!c.email) return
    const res = await fetch(`${SUPABASE_URL}/functions/v1/send-transactional-email`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${SERVICE_KEY}`, apikey: SERVICE_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ templateName: template, recipientEmail: c.email, idempotencyKey: key, templateData: { businessName: c.name, ...data } }),
    })
    if (!res.ok) console.error('Email failed', template, res.status, await res.text())
  } catch (e) { console.error('Email error', e) }
}

const planUrl = (listingId: string | null) => listingId ? `${APP_URL}/business/listing/${listingId}/plan` : `${APP_URL}/business`
const KIND_TEXT: Record<string, string> = { plan: 'your plan', owed: 'your plan', renewal: 'your plan renewal', post: 'an extra post', feature: 'featuring' }

type Payment = Record<string, any>

async function saveCard(sb: SupabaseClient, subId: string, tx: any) {
  const a = tx?.authorization
  if (!a?.reusable || !a.authorization_code) return
  await sb.from('billing_authorizations').upsert({ subscription_id: subId, authorization_code: a.authorization_code, email: tx.customer?.email ?? '', updated_at: new Date().toISOString() })
  await sb.from('business_subscriptions').update({ card_brand: a.card_type ?? a.brand ?? null, card_last4: a.last4 ?? null, updated_at: new Date().toISOString() }).eq('id', subId)
}

async function applyPaid(sb: SupabaseClient, p: Payment, tx: any) {
  if (p.subscription_id && ['plan', 'owed', 'renewal'].includes(p.kind)) {
    const { data: s } = await sb.from('business_subscriptions').select('*').eq('id', p.subscription_id).single()
    const start = p.kind === 'plan' ? today() : (s.next_charge_on ?? today())
    const anchor = p.kind === 'plan' ? Number(start.slice(8, 10)) : (s.anchor_day ?? Number(start.slice(8, 10)))
    const end = R.periodEnd(start, s.plan_interval, anchor)
    await sb.from('business_subscriptions').update({
      status: 'active', current_period_start: start, current_period_end: end,
      next_charge_on: R.nextRenewal(start, s.plan_interval, anchor), anchor_day: anchor,
      retry_count: 0, last_attempt_on: null, locked_on: null, updated_at: new Date().toISOString(),
    }).eq('id', s.id)
    await sb.from('payments').update({ period_start: start, period_end: end }).eq('id', p.id)
    await saveCard(sb, s.id, tx)
  } else if (p.kind === 'card' && p.subscription_id) {
    await saveCard(sb, p.subscription_id, tx)
    await sb.from('payments').update({ refund_pending_cents: p.amount_cents }).eq('id', p.id)
    await processRefunds(sb)
    return
  } else if (p.kind === 'post' && p.item_id) {
    const table = { event: 'events_pending', special: 'specials_pending', occasion: 'occasions_pending' }[p.item_kind as string]
    if (table) await sb.from(table).update({ payment_status: 'paid' }).eq('id', p.item_id)
  } else if (p.kind === 'feature' && p.item_id) {
    await sb.from('feature_requests').update({ payment_status: 'paid', updated_at: new Date().toISOString() }).eq('id', p.item_id)
  }
  await sendEmail(sb, 'payment-receipt', p.owner_id, p.listing_id, `receipt-${p.id}`, {
    heading: 'Thank you for your payment', amount: R.formatRand(p.amount_cents), reference: p.reference,
    lines: [`This is your receipt for ${p.description}.`],
  })
  await sb.from('payments').update({ receipt_sent_at: new Date().toISOString() }).eq('id', p.id)
}

/** The one place that decides a payment is paid: always re-reads the transaction from Paystack. */
export async function confirmReference(sb: SupabaseClient, reference: string) {
  const { data: p } = await sb.from('payments').select('*').eq('reference', reference).maybeSingle()
  if (!p) return { paid: false }
  if (p.status !== 'pending') return { paid: ['paid', 'refunded', 'partly_refunded'].includes(p.status) }
  let tx: any
  try { tx = await ps(`transaction/verify/${encodeURIComponent(reference)}`) } catch { return { paid: false } }
  const ok = tx.status === 'success' && tx.amount === p.amount_cents && tx.currency === 'ZAR'
  if (!ok) {
    if (tx.status === 'failed') await sb.from('payments').update({ status: 'failed', failure_reason: tx.gateway_response ?? 'Failed', updated_at: new Date().toISOString() }).eq('id', p.id).eq('status', 'pending')
    return { paid: false, tx }
  }
  const { data: won } = await sb.from('payments').update({ status: 'paid', paid_at: new Date().toISOString(), paystack_transaction_id: tx.id, updated_at: new Date().toISOString() })
    .eq('id', p.id).eq('status', 'pending').select('id')
  if (won?.length) await applyPaid(sb, { ...p, paystack_transaction_id: tx.id }, tx)
  return { paid: true }
}

export async function processRefunds(sb: SupabaseClient) {
  const { data: rows } = await sb.from('payments').select('*').gt('refund_pending_cents', 0).limit(50)
  for (const p of rows ?? []) {
    const cents = p.refund_pending_cents as number
    try {
      await ps('refund', { method: 'POST', body: { transaction: p.paystack_transaction_id ?? p.reference, amount: cents } })
    } catch (e) {
      console.error('Refund failed', p.id, e)
      continue
    }
    const refunded = p.refunded_cents + cents
    await sb.from('payments').update({
      refunded_cents: refunded, refund_pending_cents: 0,
      status: refunded >= p.amount_cents ? 'refunded' : 'partly_refunded', updated_at: new Date().toISOString(),
    }).eq('id', p.id)
    if (p.kind !== 'card') {
      await sendEmail(sb, 'refund-issued', p.owner_id, p.listing_id, `refund-${p.id}-${refunded}`, {
        heading: 'Your refund is on its way', amount: R.formatRand(cents), reference: p.reference,
        lines: [`We've refunded ${R.formatRand(cents)} for ${p.description}.`, 'Refunds can take 5 to 10 working days to reach your card.'],
      })
    }
  }
}

/** Charge a subscription's saved card for a renewal or a retry. */
export async function chargeSubscription(sb: SupabaseClient, s: Record<string, any>) {
  const day = today()
  const reference = `ren-${s.id.slice(0, 8)}-${s.next_charge_on}-${(s.retry_count ?? 0) + 1}`
  const { data: auth } = await sb.from('billing_authorizations').select('*').eq('subscription_id', s.id).maybeSingle()
  const { data: existing } = await sb.from('payments').select('id').eq('reference', reference).maybeSingle()
  if (!existing) {
    await sb.from('payments').insert({
      owner_id: s.owner_id, listing_id: s.listing_id, subscription_id: s.id, kind: 'renewal',
      description: `your ${s.plan_interval === 'year' ? 'yearly' : 'monthly'} plan renewal`, amount_cents: s.amount_cents, reference,
    })
  }
  let ok = false
  let reason = 'No saved card'
  if (auth) {
    try {
      const tx = await ps('transaction/charge_authorization', { method: 'POST', body: {
        authorization_code: auth.authorization_code, email: auth.email, amount: s.amount_cents, currency: 'ZAR', reference,
      } })
      reason = tx?.gateway_response ?? 'Declined'
      if (tx?.status === 'success') ok = (await confirmReference(sb, reference)).paid
    } catch (e) { reason = e instanceof Error ? e.message : 'Declined' }
  }
  if (ok) return true
  await sb.from('payments').update({ status: 'failed', failure_reason: reason, updated_at: new Date().toISOString() }).eq('reference', reference).eq('status', 'pending')
  const f = R.afterFailedCharge(s.retry_count ?? 0)
  await sb.from('business_subscriptions').update({
    status: f.lock ? 'locked' : 'past_due', retry_count: f.failed, last_attempt_on: day,
    locked_on: f.lock ? day : null, updated_at: new Date().toISOString(),
  }).eq('id', s.id)
  const lines = f.lock
    ? ['We tried for 7 days and could not take your payment, so your business portal is now locked.', 'Your listing stays live with its last approved details. Pay what is owed to unlock the portal.']
    : [f.retryNumber === 0 ? 'We could not take your plan payment today.' : `Retry ${f.retryNumber} of ${R.RETRY_DAYS} did not go through.`,
       `We will try again tomorrow. After ${R.RETRY_DAYS} days unpaid your business portal will be locked.`, 'You can pay now or update your card.']
  await sendEmail(sb, 'payment-failed', s.owner_id, s.listing_id, `failed-${reference}`, {
    heading: f.lock ? 'Your business portal is locked' : 'Your payment did not go through',
    amount: R.formatRand(s.amount_cents), lines, buttonLabel: 'Pay Now', buttonUrl: planUrl(s.listing_id),
  })
  return false
}

export { KIND_TEXT, planUrl }
