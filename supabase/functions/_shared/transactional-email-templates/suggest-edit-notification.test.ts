import { template } from './suggest-edit-notification.tsx'

const assert = (ok: boolean, message: string) => { if (!ok) throw new Error(message) }
Deno.test('notification recipient is fixed, not the sender', () => {
  assert(template.to === 'admin@hellohoedspruit.co', 'Recipient must be the admin inbox')
})
Deno.test('reply goes to the sender, never an injected header', () => {
  assert(template.replyTo({ email: 'sender@example.com' }) === 'sender@example.com', 'Reply must address the sender')
  assert(template.replyTo({ email: 'sender@example.com\r\nBcc: other@example.com' }) === undefined, 'Header injection must be refused')
})
Deno.test('stable message id belongs to the submission', () => {
  assert(template.messageId({ submissionId: 'adc1a0ad-022e-47aa-b1ed-5dc774fa3234' }) === 'adc1a0ad-022e-47aa-b1ed-5dc774fa3234', 'Message identity must not change on retries')
})
Deno.test('subjects use listing or fuel station names with a fallback', () => {
  assert(template.subject({ message: 'Listing: Example Business\nDetails: check hours' }) === 'Suggest an Edit: Example Business', 'Listing title must be used')
  assert(template.subject({ message: 'Fuel station: Example Fuel\nDetails: check hours' }) === 'Suggest an Edit: Example Fuel', 'Fuel station title must be used')
  assert(template.subject({ message: 'Please check' }) === 'New Suggest an Edit', 'Missing title must have a fallback')
})
