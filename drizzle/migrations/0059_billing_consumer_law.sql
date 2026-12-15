ALTER TABLE public.business_subscriptions
  ADD COLUMN IF NOT EXISTS year_end_notice_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS renew_yearly boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS cooling_off_waived_at timestamptz,
  ADD COLUMN IF NOT EXISTS end_reason text;
ALTER TABLE public.payments
  ADD COLUMN IF NOT EXISTS cooling_off_waived_at timestamptz;