import * as React from 'npm:react@18.3.1'
import { Body, Container, Head, Heading, Html, Preview, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'
import { CONTACT_EMAIL_RECIPIENT, safeReplyTo, suggestionSubject } from '../contactSubmissionEmail.ts'

interface Props { submissionId?: string; name?: string; email?: string; dateTime?: string; message?: string }
const Suggestion = ({ name, email, dateTime, message }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{suggestionSubject(message ?? '')}</Preview>
    <Body style={{ backgroundColor: '#ffffff', fontFamily: 'Helvetica Neue, Arial, sans-serif' }}>
      <Container style={{ padding: '24px', maxWidth: '520px' }}>
        <Text style={{ fontSize: '12px', letterSpacing: '0.18em', color: '#6B6A5E' }}>HELLO HOEDSPRUIT</Text>
        <Heading style={{ fontSize: '22px', color: '#1A1A1A' }}>{suggestionSubject(message ?? '')}</Heading>
        <Text style={text}><strong>Name:</strong> {name || 'Not provided'}</Text>
        <Text style={text}><strong>Email:</strong> {email || 'Not provided'}</Text>
        <Text style={text}><strong>Submitted:</strong> {dateTime || 'Date unavailable'} (South African time)</Text>
        <Text style={{ ...text, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>{message ?? ''}</Text>
      </Container>
    </Body>
  </Html>
)
const text = { fontSize: '15px', lineHeight: '22px', color: '#2B2420', margin: '0 0 12px' }
export const template = {
  component: Suggestion,
  subject: (data) => suggestionSubject(data.message ?? ''),
  to: CONTACT_EMAIL_RECIPIENT,
  replyTo: (data) => safeReplyTo(data.email),
  messageId: (data) => data.submissionId,
  displayName: 'Suggest an Edit notification',
  previewData: { name: 'Example Sender', email: 'sender@example.com', dateTime: '28 Dec 2026, 16:08',
    message: '[Suggest an edit]\nListing: Example Business\nWhat needs updating: Opening hours\n\nDetails:\nPlease check the hours.\nThank you.' },
} satisfies TemplateEntry
