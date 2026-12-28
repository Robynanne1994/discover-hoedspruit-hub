/** Pure rules for the fixed-recipient suggestion notification. Never rewrite the saved message. */
export const CONTACT_EMAIL_TEMPLATE = 'suggest-edit-notification'
export const CONTACT_EMAIL_RECIPIENT = 'admin@hellohoedspruit.co'

export interface ContactSubmission {
  id: string
  name: string
  email: string
  message: string
  created_at: string
}

export function suggestionSubject(message: string): string {
  const title = message.match(/^(?:Listing|Fuel station):[^\S\r\n]*(.*)$/im)?.[1]?.trim()
  return title ? `Suggest an Edit: ${title.replace(/[\r\n\u0000-\u001f\u007f]/g, ' ').slice(0, 180)}` : 'New Suggest an Edit'
}

export function safeReplyTo(value: unknown): string | undefined {
  if (typeof value !== 'string' || /[\r\n\u0000]/.test(value)) return undefined
  const email = value.trim()
  return email.length <= 254 && /^[^\s<>@,;]+@[^\s<>@,;]+\.[^\s<>@,;]+$/.test(email) ? email : undefined
}

export function submissionDateTime(createdAt: string): string {
  const date = new Date(createdAt)
  if (!Number.isFinite(date.getTime())) return 'Date unavailable'
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Africa/Johannesburg', day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(date)
}

export function submissionTemplateData(row: ContactSubmission) {
  return { submissionId: row.id, name: row.name, email: row.email,
    dateTime: submissionDateTime(row.created_at), message: row.message }
}

/** Constant-work comparison: never trust decoded, unverified JWT claims. */
export function isServerToken(header: string | null, key: string): boolean {
  const token = header?.match(/^Bearer (\S+)$/i)?.[1] ?? ''
  if (!key || token.length !== key.length) return false
  let diff = 0
  for (let i = 0; i < key.length; i++) diff |= token.charCodeAt(i) ^ key.charCodeAt(i)
  return diff === 0
}
