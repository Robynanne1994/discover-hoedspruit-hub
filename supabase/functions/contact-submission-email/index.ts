import { createClient } from 'npm:@supabase/supabase-js@2'
import { corsHeaders } from 'npm:@supabase/supabase-js@2/cors'
import { z } from 'npm:zod@3.25.76'
import { CONTACT_EMAIL_TEMPLATE, isServerToken } from '../_shared/contactSubmissionEmail.ts'
import { dispatchContactEmail, failureLog } from './handler.ts'

const Body = z.object({ submission_id: z.string().uuid() }).strict()
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { ...corsHeaders, 'Content-Type': 'application/json' },
})

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405)
  const url = Deno.env.get('SUPABASE_URL')
  const key = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !key) return json({ error: 'Server configuration error' }, 500)
  const sb = createClient(url, key)
  // The existing private queue worker is the caller. Never accept the public app key.
  if (!isServerToken(req.headers.get('Authorization'), key)) return json({ error: 'Unauthorized' }, 401)
  const parsed = Body.safeParse(await req.json().catch(() => null))
  if (!parsed.success) return json({ error: parsed.error.flatten().fieldErrors }, 400)
  const result = await dispatchContactEmail(parsed.data.submission_id, key, {
    verify: async () => true, // server token checked above
    read: async (id) => {
      const { data, error } = await sb.from('contact_submissions').select('id,name,email,message,created_at').eq('id', id).maybeSingle()
      if (error) throw new Error('Could not read suggestion')
      return data
    },
    sent: async (id) => {
      const { data, error } = await sb.from('email_send_log').select('id').eq('message_id', id).eq('status', 'sent').maybeSingle()
      if (error) throw new Error('Could not check previous send')
      return !!data
    },
    send: async (id, templateData) => {
      const response = await fetch(`${url}/functions/v1/send-transactional-email`, {
        method: 'POST', headers: { Authorization: `Bearer ${key}`, apikey: key, 'Content-Type': 'application/json' },
        body: JSON.stringify({ templateName: CONTACT_EMAIL_TEMPLATE, idempotencyKey: id, templateData }),
      })
      if (!response.ok) throw new Error(`Email sender returned ${response.status}`)
      return await response.json()
    },
    logFailure: async (id, error) => {
      const { error: logError } = await sb.from('email_send_log').insert(failureLog(id, error))
      if (logError) throw logError
    },
  })
  return json(result.body, result.status)
})
