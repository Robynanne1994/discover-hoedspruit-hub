import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3.23.8'
import { authenticateCronRequest } from '../_shared/cron-auth.ts'
import * as R from '../_shared/billingRules.ts'
import { admin, chargeSubscription, planUrl, processRefunds, sendEmail, today } from '../_shared/paystackCore.ts'

const longDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
const Body = z.union([
  z.object({ action: z.literal('run') }),
  z.object({ action: z.literal('refund'), payment_id: z.string().uuid(), cents: z.number().int().positive() }),
  z.object({ action: z.literal('claim_approved'), claim_id: z.string().uuid() }),
  z.object({ action: z.literal('end_plan'), subscription_id: z.string().uuid(), reason: z.enum(['false_claim', 'guidelines']) }),
])

async function isAdmin(authHeader: string) {
  const token = authHeader.replace(/^Bearer\s+/i, '')
  if (!token) return false
  const c = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY') ?? Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!, { global: { headers: { Authorization: authHeader } } })
  const { data: { user } } = await c.auth.getUser(token)
  if (!user) return false
  const { data } = await c.rpc('has_role', { _user_id: user.id, _role: 'admin' })
  return !!data
}
const isScheduler = (req: Request) => authenticateCronRequest(req) === null

async function run() {
  const sb = admin()
  const day = today()
  const out = { renewed: 0, failed: 0, ended: 0, cancelled: 0, notices: 0, toMonthly: 0 }
  // Year-end email, about 2 months (40 to 45 business days) before a yearly plan ends.
  const { data: yearly } = await sb.from('business_subscriptions').select('*').eq('status', 'active').eq('plan_interval', 'year').is('year_end_notice_sent_at', null)
  for (const s of yearly ?? []) {
    if (!s.current_period_end || !R.yearEndNoticeDue(s.current_period_end, day, s.year_end_notice_sent_at)) continue
    const monthly = R.formatRand(R.planPrice(s.tier, 'month'))
    await sendEmail(sb, 'business-notice', s.owner_id, s.listing_id, `year-end-${s.id}-${s.current_period_end}`, {
      heading: 'Your yearly plan is ending',
      lines: [`Your yearly plan ends on ${longDate(s.current_period_end)}. It will not renew for another year by itself.`,
        `Your options: renew yearly at ${R.formatRand(R.planPrice(s.tier, 'year'))} from Plan & Billing, or do nothing and move to monthly at ${monthly} a month from the day after it ends. You can also cancel at any time.`],
      buttonLabel: 'See My Options', buttonUrl: planUrl(s.listing_id),
    })
    await sb.from('business_subscriptions').update({ year_end_notice_sent_at: new Date().toISOString() }).eq('id', s.id)
    out.notices++
  }
  const { data: due } = await sb.from('business_subscriptions').select('*').eq('status', 'active').lte('next_charge_on', day).is('cancel_requested_at', null)
  for (const s0 of due ?? []) {
    let s = s0
    if (s.plan_interval === 'year') {
      // Yearly plans never roll into another year unless the business chose to: otherwise move to monthly.
      const next = s.renew_yearly
        ? { renew_yearly: false, year_end_notice_sent_at: null }
        : { plan_interval: 'month', amount_cents: R.planPrice(s.tier, 'month'), renew_yearly: false, year_end_notice_sent_at: null }
      const { data } = await sb.from('business_subscriptions').update({ ...next, updated_at: new Date().toISOString() }).eq('id', s.id).select('*').single()
      s = data
      if (!s0.renew_yearly) out.toMonthly++
    }
    ;(await chargeSubscription(sb, s)) ? out.renewed++ : out.failed++
  }
  const { data: overdue } = await sb.from('business_subscriptions').select('*').eq('status', 'past_due')
  for (const s of overdue ?? []) if (R.retryDue(s.last_attempt_on, day)) (await chargeSubscription(sb, s)) ? out.renewed++ : out.failed++
  const { data: locked } = await sb.from('business_subscriptions').select('*').eq('status', 'locked')
  for (const s of locked ?? []) {
    if (!R.lockExpired(s.locked_on, day)) continue
    await sb.from('business_subscriptions').update({ status: 'ended', ended_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', s.id)
    await sb.from('listing_managers').delete().eq('listing_id', s.listing_id).eq('user_id', s.owner_id)
    await sendEmail(sb, 'business-notice', s.owner_id, s.listing_id, `ended-${s.id}`, {
      heading: 'Your claim has ended', lines: ['Your plan stayed unpaid for more than 90 days, so your claim on this listing has ended.', 'The listing stays live as a basic listing. You can claim it again at any time.'],
      buttonLabel: 'Claim Again', buttonUrl: 'https://app.hellohoedspruit.co/business/claim',
    })
    out.ended++
  }
  const { data: ending } = await sb.from('business_subscriptions').select('*').eq('status', 'cancelling').lt('current_period_end', day)
  for (const s of ending ?? []) {
    await sb.from('business_subscriptions').update({ status: 'cancelled', ended_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq('id', s.id)
    await sendEmail(sb, 'business-notice', s.owner_id, s.listing_id, `cancelled-${s.id}`, {
      heading: 'Your plan has ended', lines: ['Your cancelled plan has now ended and your listing is back to a basic listing. Nothing has been deleted.', 'You can choose a plan again whenever you like.'],
      buttonLabel: 'Choose a Plan', buttonUrl: planUrl(s.listing_id),
    })
    out.cancelled++
  }
  await processRefunds(sb)
  return out
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  try {
    const parsed = Body.safeParse(await req.json().catch(() => ({ action: 'run' })))
    if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)
    const b = parsed.data
    const adminCaller = await isAdmin(req.headers.get('Authorization') ?? '')
    if (b.action === 'run') {
      if (!adminCaller && !isScheduler(req)) return json({ error: 'Not allowed' }, 401)
      return json(await run())
    }
    if (!adminCaller) return json({ error: 'Not allowed' }, 403)
    const sb = admin()
    if (b.action === 'claim_approved') {
      const { data: c } = await sb.from('claim_requests').select('id, user_id, listing_id, status').eq('id', b.claim_id).maybeSingle()
      if (!c || c.status !== 'approved') return json({ error: 'Claim not approved' }, 409)
      await sendEmail(sb, 'business-notice', c.user_id, c.listing_id, `claim-approved-${c.id}`, {
        heading: 'Your claim is approved',
        lines: ['Your claim has been approved. Choose a monthly or yearly plan to start managing your listing.', 'Billing starts the day you pay.'],
        buttonLabel: 'Choose a Plan', buttonUrl: planUrl(c.listing_id),
      })
      return json({ ok: true })
    }
    if (b.action === 'end_plan') {
      const { data: s } = await sb.from('business_subscriptions').select('*').eq('id', b.subscription_id).maybeSingle()
      if (!s || !['active', 'past_due', 'locked', 'cancelling'].includes(s.status)) return json({ error: 'This plan is not running' }, 409)
      const r = s.current_period_start && s.status !== 'cancelling'
        ? R.adminEndRefund(s.plan_interval, s.amount_cents, s.current_period_start, s.anchor_day, today())
        : { refundMonths: 0, refundCents: 0 }
      const now = new Date().toISOString()
      await sb.from('business_subscriptions').update({ status: 'cancelled', end_reason: b.reason, ended_at: now, next_charge_on: null, cancel_requested_at: s.cancel_requested_at ?? now, updated_at: now }).eq('id', s.id)
      let refundCents = 0
      if (r.refundCents > 0) {
        const { data: paid } = await sb.from('payments').select('*').eq('subscription_id', s.id).in('kind', ['plan', 'owed', 'renewal'])
          .in('status', ['paid', 'partly_refunded']).eq('period_start', s.current_period_start).order('paid_at', { ascending: false }).limit(1).maybeSingle()
        if (paid) {
          refundCents = Math.min(r.refundCents, paid.amount_cents - paid.refunded_cents - paid.refund_pending_cents)
          if (refundCents > 0) { await sb.from('payments').update({ refund_pending_cents: paid.refund_pending_cents + refundCents }).eq('id', paid.id); await processRefunds(sb) }
        }
      }
      const why = b.reason === 'false_claim' ? 'the claim on this listing was found to be false' : 'our Community Guidelines were not followed'
      await sendEmail(sb, 'business-notice', s.owner_id, s.listing_id, `admin-ended-${s.id}`, {
        heading: 'Your plan has been ended',
        lines: [`We have ended your plan because ${why}. Your listing stays live as a basic listing. Nothing has been deleted.`,
          refundCents > 0 ? `We are refunding ${R.formatRand(refundCents)} for the unused full months, minus one month.` : 'No refund is due on this plan.'],
      })
      return json({ refund_cents: refundCents })
    }
    const { data: p } = await sb.from('payments').select('*').eq('id', b.payment_id).maybeSingle()
    if (!p || !['paid', 'partly_refunded'].includes(p.status)) return json({ error: 'This payment cannot be refunded' }, 409)
    if (b.cents > p.amount_cents - p.refunded_cents) return json({ error: 'That is more than is left to refund' }, 400)
    await sb.from('payments').update({ refund_pending_cents: b.cents }).eq('id', p.id)
    await processRefunds(sb)
    const { data: after } = await sb.from('payments').select('status, refunded_cents, refund_pending_cents').eq('id', p.id).single()
    if (after.refund_pending_cents > 0) return json({ error: 'Paystack did not accept the refund. It will be tried again tonight.' }, 502)
    return json(after)
  } catch (e) {
    console.error('paystack-billing error', e)
    return json({ error: e instanceof Error ? e.message : 'Something went wrong' }, 500)
  }
})
