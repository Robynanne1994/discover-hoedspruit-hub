import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3.23.8'
import * as R from '../_shared/billingRules.ts'
import { admin, confirmReference, processRefunds, ps, PaystackError, today } from '../_shared/paystackCore.ts'

// Live key: only the real site. Test key (sk_test_): the Lovable preview and test addresses too.
const LIVE_ORIGINS = ['https://app.hellohoedspruit.co', 'https://hello-hoedspruit-hub.lovable.app']
const TEST_ORIGINS = ['https://id-preview--090761ea-efdc-4e3f-ac22-6e2ad0989e23.lovable.app',
  'https://project--090761ea-efdc-4e3f-ac22-6e2ad0989e23.lovable.app',
  'https://project--090761ea-efdc-4e3f-ac22-6e2ad0989e23-dev.lovable.app', 'http://localhost:8080']
const isTestKey = () => (Deno.env.get('PAYSTACK_SECRET_KEY') ?? '').startsWith('sk_test_')
const isAppOrigin = (o: string) => {
  if (!URL.canParse(o)) return false
  const origin = new URL(o).origin
  return LIVE_ORIGINS.includes(origin) || (isTestKey() && TEST_ORIGINS.includes(origin))
}

const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('start_plan'), listing_id: z.string().uuid(), interval: z.enum(['month', 'year']), cooling_off_ack: z.literal(true), origin: z.string() }),
  z.object({ action: z.literal('pay_owed'), subscription_id: z.string().uuid(), cooling_off_ack: z.literal(true), origin: z.string() }),
  z.object({ action: z.literal('renew_yearly'), subscription_id: z.string().uuid(), renew: z.boolean(), cooling_off_ack: z.boolean().optional() }),
  z.object({ action: z.literal('card'), subscription_id: z.string().uuid(), origin: z.string() }),
  z.object({ action: z.literal('pay_post'), post_kind: z.enum(['event', 'special', 'occasion']), post_id: z.string().uuid(), origin: z.string() }),
  z.object({ action: z.literal('pay_feature'), feature_id: z.string().uuid(), origin: z.string() }),
  z.object({ action: z.literal('confirm'), reference: z.string().min(1).max(120) }),
  z.object({ action: z.literal('cancel_plan'), subscription_id: z.string().uuid() }),
  z.object({ action: z.literal('cancel_feature'), feature_id: z.string().uuid() }),
  z.object({ action: z.literal('process_refunds') }),
])

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
const OPEN = ['active', 'past_due', 'locked', 'cancelling']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const authHeader = req.headers.get('Authorization') ?? ''
    const userClient = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!, { global: { headers: { Authorization: authHeader } } })
    const { data: { user } } = await userClient.auth.getUser(authHeader.replace(/^Bearer\s+/i, ''))
    if (!user?.email) return json({ error: 'Please sign in' }, 401)
    const parsed = Body.safeParse(await req.json().catch(() => null))
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)
    const b = parsed.data
    if ('origin' in b && !isAppOrigin(b.origin)) return json({ error: 'Unknown origin' }, 400)
    const { data: access } = await userClient.rpc('business_access_allowed')
    if (!access) return json({ error: 'Not allowed' }, 403)
    const sb = admin()

    const manages = async (listingId: string) => {
      const { data } = await sb.from('listing_managers').select('listing_id').eq('listing_id', listingId).eq('user_id', user.id).maybeSingle()
      return !!data
    }
    const ownSub = async (id: string) => {
      const { data } = await sb.from('business_subscriptions').select('*').eq('id', id).eq('owner_id', user.id).maybeSingle()
      return data
    }
    const checkout = async (row: { listing_id: string | null; subscription_id?: string | null; cooling_off_waived_at?: string; kind: string; item_kind?: string; item_id?: string; description: string; amount_cents: number; reference: string }, returnPath: string, origin: string) => {
      const { data: reuse } = await sb.from('payments').select('*').eq('owner_id', user.id).eq('kind', row.kind).eq('status', 'pending')
        .eq('amount_cents', row.amount_cents).match(row.item_id ? { item_id: row.item_id } : { subscription_id: row.subscription_id })
        .not('authorization_url', 'is', null).gt('created_at', new Date(Date.now() - 20 * 3600_000).toISOString()).limit(1).maybeSingle()
      if (reuse) {
        if (row.cooling_off_waived_at) await sb.from('payments').update({ cooling_off_waived_at: row.cooling_off_waived_at }).eq('id', reuse.id)
        return json({ authorization_url: reuse.authorization_url, reference: reuse.reference })
      }
      const { data: p, error } = await sb.from('payments').insert({ ...row, owner_id: user.id }).select('*').single()
      if (error) throw error
      const tx = await ps('transaction/initialize', { method: 'POST', body: {
        email: user.email, amount: p.amount_cents, currency: 'ZAR', reference: p.reference,
        callback_url: `${origin}${returnPath}`, metadata: { payment_id: p.id, kind: p.kind },
      } })
      await sb.from('payments').update({ access_code: tx.access_code, authorization_url: tx.authorization_url }).eq('id', p.id)
      return json({ authorization_url: tx.authorization_url, reference: p.reference })
    }
    const stamp = Date.now().toString(36)
    const ackedAt = new Date().toISOString()

    switch (b.action) {
      case 'start_plan': {
        if (!(await manages(b.listing_id))) return json({ error: 'Not allowed' }, 403)
        const { data: open } = await sb.from('business_subscriptions').select('*').eq('listing_id', b.listing_id).in('status', ['awaiting_payment', ...OPEN])
        const current = open?.[0]
        if (current && current.status !== 'awaiting_payment') return json({ error: 'This listing already has a plan' }, 409)
        const { count } = await sb.from('business_subscriptions').select('id', { count: 'exact', head: true })
          .eq('owner_id', user.id).neq('listing_id', b.listing_id).in('status', OPEN)
        const tier: R.PlanTier = (count ?? 0) > 0 ? 'extra' : 'first'
        const amount = R.planPrice(tier, b.interval)
        let sub = current
        if (sub) {
          const { data } = await sb.from('business_subscriptions').update({ tier, plan_interval: b.interval, amount_cents: amount, cooling_off_waived_at: ackedAt, updated_at: new Date().toISOString() }).eq('id', sub.id).select('*').single()
          sub = data
        } else {
          const { data, error } = await sb.from('business_subscriptions').insert({ owner_id: user.id, listing_id: b.listing_id, tier, plan_interval: b.interval, amount_cents: amount, cooling_off_waived_at: ackedAt }).select('*').single()
          if (error) throw error
          sub = data
        }
        return checkout({ listing_id: b.listing_id, subscription_id: sub.id, cooling_off_waived_at: ackedAt, kind: 'plan', description: `your ${b.interval === 'year' ? 'yearly' : 'monthly'} plan`, amount_cents: amount, reference: `plan-${sub.id.slice(0, 8)}-${stamp}` }, `/business/listing/${b.listing_id}/plan`, b.origin)
      }
      case 'pay_owed': {
        const s = await ownSub(b.subscription_id)
        if (!s || !['past_due', 'locked'].includes(s.status)) return json({ error: 'Nothing is owed' }, 409)
        await sb.from('business_subscriptions').update({ cooling_off_waived_at: ackedAt }).eq('id', s.id)
        return checkout({ listing_id: s.listing_id, subscription_id: s.id, cooling_off_waived_at: ackedAt, kind: 'owed', description: 'your overdue plan payment', amount_cents: s.amount_cents, reference: `owed-${s.id.slice(0, 8)}-${stamp}` }, `/business/listing/${s.listing_id}/plan`, b.origin)
      }
      case 'renew_yearly': {
        const s = await ownSub(b.subscription_id)
        if (!s || s.status !== 'active' || s.plan_interval !== 'year' || !s.current_period_end) return json({ error: 'Only an active yearly plan can be renewed' }, 409)
        if (b.renew && b.cooling_off_ack !== true) return json({ error: 'Please tick the box to confirm' }, 400)
        if (R.businessDaysBetween(today(), s.current_period_end) > 80) return json({ error: 'You can choose this from about 4 months before your year ends' }, 409)
        await sb.from('business_subscriptions').update({ renew_yearly: b.renew, ...(b.renew ? { cooling_off_waived_at: ackedAt } : {}), updated_at: ackedAt }).eq('id', s.id)
        return json({ renew_yearly: b.renew })
      }
      case 'card': {
        const s = await ownSub(b.subscription_id)
        if (!s || !OPEN.includes(s.status)) return json({ error: 'No plan to update' }, 409)
        return checkout({ listing_id: s.listing_id, subscription_id: s.id, kind: 'card', description: 'a card check (refunded straight away)', amount_cents: R.CARD_CHECK_CENTS, reference: `card-${s.id.slice(0, 8)}-${stamp}` }, `/business/listing/${s.listing_id}/plan`, b.origin)
      }
      case 'pay_post': {
        const table = { event: 'events_pending', special: 'specials_pending', occasion: 'occasions_pending' }[b.post_kind]
        const { data: r } = await sb.from(table).select('id, owner_id, listing_id, billing, payment_status, status, payload').eq('id', b.post_id).maybeSingle()
        if (!r || r.owner_id !== user.id || r.billing !== 'extra' || r.payment_status !== 'awaiting_payment' || r.status !== 'pending') return json({ error: 'Nothing to pay' }, 409)
        return checkout({ listing_id: r.listing_id, kind: 'post', item_kind: b.post_kind, item_id: r.id, description: `an extra post: ${r.payload?.title ?? b.post_kind}`, amount_cents: R.POST_CENTS, reference: `post-${r.id.slice(0, 8)}-${stamp}` }, `/business/listing/${r.listing_id}/posts`, b.origin)
      }
      case 'pay_feature': {
        const { data: f } = await sb.from('feature_requests').select('*').eq('id', b.feature_id).maybeSingle()
        if (!f || !(await manages(f.listing_id)) || f.status !== 'pending' || f.payment_status !== 'awaiting_payment') return json({ error: 'Nothing to pay' }, 409)
        if (f.feature_start < today()) return json({ error: 'This booking has expired' }, 409)
        return checkout({ listing_id: f.listing_id, kind: 'feature', item_kind: 'feature', item_id: f.id, description: `featuring for ${f.weeks} week${f.weeks === 1 ? '' : 's'}`, amount_cents: f.price_cents, reference: `feat-${f.id.slice(0, 8)}-${stamp}` }, `/business/listing/${f.listing_id}/featuring`, b.origin)
      }
      case 'confirm': {
        const { data: p } = await sb.from('payments').select('owner_id').eq('reference', b.reference).maybeSingle()
        if (!p || p.owner_id !== user.id) return json({ paid: false })
        const r = await confirmReference(sb, b.reference)
        return json({ paid: r.paid })
      }
      case 'cancel_plan': {
        const s = await ownSub(b.subscription_id)
        if (!s) return json({ error: 'Not allowed' }, 403)
        const now = new Date().toISOString()
        if (['awaiting_payment', 'past_due', 'locked'].includes(s.status)) {
          await sb.from('business_subscriptions').update({ status: 'cancelled', cancel_requested_at: now, ended_at: now, next_charge_on: null, updated_at: now }).eq('id', s.id)
          return json({ status: 'cancelled', refund_cents: 0, access_ends: null })
        }
        if (s.status !== 'active') return json({ error: 'This plan is already cancelled' }, 409)
        if (s.plan_interval === 'month') {
          await sb.from('business_subscriptions').update({ status: 'cancelling', cancel_requested_at: now, next_charge_on: null, updated_at: now }).eq('id', s.id)
          return json({ status: 'cancelling', refund_cents: 0, access_ends: s.current_period_end })
        }
        const y = R.yearlyCancel(s.amount_cents, s.current_period_start, s.anchor_day, today())
        await sb.from('business_subscriptions').update({ status: 'cancelling', cancel_requested_at: now, next_charge_on: null, current_period_end: y.accessEnds, updated_at: now }).eq('id', s.id)
        if (y.refundCents > 0) {
          const { data: paid } = await sb.from('payments').select('id').eq('subscription_id', s.id).in('kind', ['plan', 'owed', 'renewal'])
            .eq('status', 'paid').eq('period_start', s.current_period_start).order('paid_at', { ascending: false }).limit(1).maybeSingle()
          if (paid) { await sb.from('payments').update({ refund_pending_cents: y.refundCents }).eq('id', paid.id); await processRefunds(sb) }
        }
        return json({ status: 'cancelling', refund_cents: y.refundCents, access_ends: y.accessEnds })
      }
      case 'cancel_feature': {
        const { data, error } = await userClient.rpc('cancel_feature_request', { _id: b.feature_id })
        if (error) return json({ error: error.message }, 409)
        await processRefunds(sb)
        return json({ refund_cents: data })
      }
      case 'process_refunds': {
        await processRefunds(sb)
        return json({ ok: true })
      }
    }
  } catch (e) {
    const status = e instanceof PaystackError ? e.status : 500
    console.error('paystack-portal error', e)
    return json({ error: e instanceof Error ? e.message : 'Something went wrong' }, status >= 400 ? status : 500)
  }
})
