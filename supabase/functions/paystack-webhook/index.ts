import { admin, confirmReference, verifySignature } from '../_shared/paystackCore.ts'

// Paystack calls this without a user session. Every request must carry Paystack's
// signature, and every event is re-read from Paystack before anything changes.
Deno.serve(async (req) => {
  if (req.method !== 'POST') return new Response('ok', { status: 200 })
  const raw = await req.text()
  if (!(await verifySignature(raw, req.headers.get('x-paystack-signature')))) return new Response('bad signature', { status: 401 })
  let event: { event?: string; data?: { reference?: string } } = {}
  try { event = JSON.parse(raw) } catch { return new Response('ok', { status: 200 }) }
  try {
    if (event.event === 'charge.success' && typeof event.data?.reference === 'string') {
      await confirmReference(admin(), event.data.reference)
    }
  } catch (e) { console.error('webhook error', e); return new Response('retry', { status: 500 }) }
  return new Response('ok', { status: 200 })
})
