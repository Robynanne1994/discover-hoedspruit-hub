import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { createClient } from 'npm:@supabase/supabase-js@2'
import { z } from 'npm:zod@3.23.8'
import { authenticateCronRequest } from '../_shared/cron-auth.ts'
import * as R from '../_shared/billingRules.ts'
import { admin, chargeSubscription, planUrl, processRefunds, sendEmail, today } from '../_shared/paystackCore.ts'

const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
const Body = z.union([
  z.object({ action: z.literal('run') }),
  z.object({ action: z.literal('refund'), payment_id: z.string().uuid(), cents: z.number().int().positive() }),
  z.object({ action: z.literal('claim_approved'), claim_id: z.string().uuid() }),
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
  const out = { renewed: 0, failed: 0, ended: 0, cancelled: 0 }
  const { data: due } = await sb.from('business_subscriptions').select('*').eq('status', 'active').lte('next_charge_on', day).is('cancel_requested_at', null)
  for (const s of due ?? []) (await chargeSubscription(sb, s)) ? out.renewed++ : out.failed++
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
