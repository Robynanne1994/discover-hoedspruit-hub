import { CONTACT_EMAIL_RECIPIENT, CONTACT_EMAIL_TEMPLATE, submissionTemplateData, type ContactSubmission } from '../_shared/contactSubmissionEmail.ts'

export interface ContactEmailDependencies {
  verify(secret: string): Promise<boolean>
  read(id: string): Promise<ContactSubmission | null>
  sent(id: string): Promise<boolean>
  send(id: string, data: ReturnType<typeof submissionTemplateData>): Promise<{ success?: boolean; queued?: boolean; reason?: string }>
  logFailure(id: string, error: string): Promise<void>
}

/** Receives only an id. All content and the fixed recipient come from trusted server code. */
export async function dispatchContactEmail(id: string, secret: string, deps: ContactEmailDependencies) {
  if (!await deps.verify(secret)) return { status: 401, body: { error: 'Unauthorized' } }
  try {
    const row = await deps.read(id)
    if (!row) return { status: 404, body: { error: 'Submission not found' } }
    if (await deps.sent(id)) return { status: 200, body: { success: true, alreadySent: true } }
    const outcome = await deps.send(id, submissionTemplateData(row))
    if (outcome.success || outcome.reason === 'email_suppressed') return { status: 200, body: outcome }
    throw new Error('Notification could not be queued')
  } catch (error) {
    // Never return private content or transport credentials. The insert has already committed.
    const message = error instanceof Error ? error.message : 'Notification failed'
    await deps.logFailure(id, message).catch(() => console.error('Could not log suggestion email failure', { id }))
    return { status: 500, body: { error: 'Notification failed' } }
  }
}

export const failureLog = (id: string, error: string) => ({
  message_id: id, template_name: CONTACT_EMAIL_TEMPLATE, recipient_email: CONTACT_EMAIL_RECIPIENT,
  status: 'failed', error_message: error.slice(0, 1000), metadata: { submission_id: id },
})
