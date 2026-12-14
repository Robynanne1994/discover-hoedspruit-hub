import type * as React from 'npm:react@18.3.1'
import { businessNotice, paymentFailed, receipt, refundIssued } from './billing.tsx'

export interface TemplateEntry {
  component: React.ComponentType<any>
  subject: string | ((data: Record<string, any>) => string)
  displayName?: string
  previewData?: Record<string, any>
  to?: string
}

export const TEMPLATES: Record<string, TemplateEntry> = {
  'payment-receipt': receipt,
  'payment-failed': paymentFailed,
  'refund-issued': refundIssued,
  'business-notice': businessNotice,
}
