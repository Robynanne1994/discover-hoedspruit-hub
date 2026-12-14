import * as React from 'npm:react@18.3.1'
import { Body, Button, Container, Head, Heading, Html, Preview, Section, Text } from 'npm:@react-email/components@0.0.22'
import type { TemplateEntry } from './registry.ts'

interface Props {
  businessName?: string
  heading?: string
  lines?: string[]
  amount?: string
  reference?: string
  buttonLabel?: string
  buttonUrl?: string
}

const Notice = ({ businessName, heading, lines, amount, reference, buttonLabel, buttonUrl }: Props) => (
  <Html lang="en" dir="ltr">
    <Head />
    <Preview>{heading ?? 'Hello Hoedspruit business update'}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Text style={brand}>Hello Hoedspruit</Text>
        <Heading style={h1}>{heading ?? 'Business update'}</Heading>
        <Text style={text}>{businessName ? `Hi ${businessName},` : 'Hi there,'}</Text>
        {(lines ?? []).map((l, i) => <Text key={i} style={text}>{l}</Text>)}
        {(amount || reference) && (
          <Section style={box}>
            {amount && <Text style={boxText}><strong>Amount:</strong> {amount}</Text>}
            {reference && <Text style={boxText}><strong>Reference:</strong> {reference}</Text>}
          </Section>
        )}
        {buttonUrl && <Button href={buttonUrl} style={button}>{buttonLabel ?? 'Open Your Business'}</Button>}
        <Text style={muted}>Prices are in rand. Hello Hoedspruit is not VAT registered.</Text>
      </Container>
    </Body>
  </Html>
)

const entry = (subject: (d: Record<string, any>) => string, displayName: string, previewData: Props) =>
  ({ component: Notice, subject, displayName, previewData }) satisfies TemplateEntry

export const receipt = entry((d) => `Receipt: ${d.amount ?? 'your payment'}`, 'Payment receipt',
  { businessName: 'Robyns Trading', heading: 'Thank you for your payment', lines: ['This is your receipt for the Monthly plan.'], amount: 'R299', reference: 'sub-123' })
export const paymentFailed = entry(() => 'Your Hello Hoedspruit payment did not go through', 'Payment failed',
  { businessName: 'Robyns Trading', heading: 'Your payment did not go through', lines: ['We will try again tomorrow.'], amount: 'R299', buttonLabel: 'Pay Now', buttonUrl: 'https://app.hellohoedspruit.co/business' })
export const refundIssued = entry((d) => `Refund: ${d.amount ?? 'on its way'}`, 'Refund issued',
  { businessName: 'Robyns Trading', heading: 'Your refund is on its way', lines: ['Refunds can take 5 to 10 working days to reach your card.'], amount: 'R50' })
export const businessNotice = entry((d) => d.heading ?? 'Hello Hoedspruit business update', 'Business notice',
  { businessName: 'Robyns Trading', heading: 'Your claim is approved', lines: ['Choose a plan to start managing your listing.'], buttonLabel: 'Choose a Plan', buttonUrl: 'https://app.hellohoedspruit.co/business' })

const main = { backgroundColor: '#ffffff', fontFamily: 'Helvetica Neue, Arial, sans-serif' }
const container = { padding: '24px 24px', maxWidth: '520px' }
const brand = { fontSize: '12px', letterSpacing: '0.18em', textTransform: 'uppercase' as const, color: '#6B6A5E', margin: '0 0 12px' }
const h1 = { fontSize: '22px', fontWeight: 700, color: '#1A1A1A', margin: '0 0 16px' }
const text = { fontSize: '15px', lineHeight: '22px', color: '#2B2420', margin: '0 0 12px' }
const box = { backgroundColor: '#F5F0E8', borderRadius: '12px', padding: '12px 16px', margin: '8px 0 16px' }
const boxText = { fontSize: '14px', color: '#2B2420', margin: '4px 0' }
const button = { backgroundColor: '#423324', color: '#ffffff', borderRadius: '999px', padding: '12px 22px', fontSize: '15px', fontWeight: 600, textDecoration: 'none' }
const muted = { fontSize: '12px', color: '#6B6A5E', margin: '20px 0 0' }
