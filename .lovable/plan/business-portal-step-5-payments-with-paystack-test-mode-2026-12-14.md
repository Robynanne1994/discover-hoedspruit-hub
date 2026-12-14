# Business Portal Step 5: Payments with Paystack (test mode)

Everything stays behind the business features switch, web only, blocked in the phone app. Normal users see no change.

## Prices (rand, no VAT)
- First claimed listing: R299/month or R2,990/year
- Each extra listing for the same business: R199/month or R1,990/year
- Extra post: R50 once-off
- Featuring: R250 per week, once-off

## How it works for the business
1. Claim approved by you -> email "Your claim is approved, choose a plan" with a link to the portal.
2. Portal shows a Plan page: monthly or yearly, price shown (R299 or R199 depending on whether it is their first listing). "Pay Now" opens Paystack checkout.
3. Billing starts the day they pay. Monthly renews on the same day each month (last day of month if shorter), yearly on the same date next year.
4. Until the first payment, the listing editor and posts stay locked with a "Choose a plan to start" card.
5. Extra posts (R50) and featuring (R250 x weeks) are paid at booking. Only after payment succeeds does the request reach your Submissions or Featuring page. If you reject it, a full refund is sent through Paystack automatically. Withdrawn before your decision: also refunded in full.
6. Receipt email for every successful payment, and a refund email for every refund.

## Renewals and failed payments
- The app renews each plan itself using the card saved at the first payment, so retries are fully under our control.
- On the due date the app charges once. If it fails, it tries again once a day for 7 days and emails the business each time ("Payment failed, attempt n of 7", with a Pay Now link).
- After 7 failed days the portal locks: the business sees only a "Payment needed" page. The listing stays live with its last approved details.
- Paying what is owed (Pay Now) unlocks the portal straight away and the next renewal date moves forward from the original due date.

## Updating the card
- "Update Card" button in the portal opens a small Paystack checkout (a R1 check, refunded straight away). The new card replaces the saved one for future renewals.
- Any Pay Now payment also saves its card for future renewals.

## Long locks
- If a portal stays locked for more than 90 days, the subscription ends and the claim is released. The business must claim the listing again. The listing stays live as a basic listing; nothing is deleted.

## Cancelling
- "Cancel Plan" in the portal, with a confirm dialog.
- Monthly: access runs to the end of the paid month, then the listing goes back to a basic listing (claim kept, manager kept, nothing deleted; portal editing locked until they subscribe again).
- Yearly: access ends at the end of the current month; the full unused months are refunded through Paystack (yearly price / 12 x unused full months).

## Cancelling featuring
- Before it starts: full refund.
- After it has started: refund only the weeks that haven't started yet (R250 each). No refund for weeks already shown. Booked places for refunded weeks are freed.

## Who can change subscription status
Only the Paystack webhook handler and admins. Businesses can only start a checkout or request a cancel; status columns stay protected by the existing guard.

## Admin: Businesses -> Payments
Table like your other admin tables: date, business, listing, what for (plan, post, featuring), amount, status (paid, failed, refunded, partly refunded), Paystack reference. Click a row for details. Refund button (full or a chosen amount) with a confirm dialog. Filters by status. Each business's plan status and next renewal date also shown.

## Setup steps you'll do
1. After the payment functions are built, I'll open the secure secrets form for your Paystack test secret key (sk_test_...). Never paste it in chat.
2. I'll tell you the webhook URL to paste into Paystack under Settings -> API Keys & Webhooks (test mode). It will be: https://dgkfsavtyclwkramearr.supabase.co/functions/v1/paystack-webhook
3. When going live later, swap to the live key and paste the same URL in live mode.

## Technical details
- Direct Paystack API with secret PAYSTACK_SECRET_KEY (the Lovable Paystack connector does not allow charge_authorization, which renewals and retries need). Webhook verified with HMAC SHA512 x-paystack-signature using that key, and every event re-verified with transaction/verify before acting.
- No Paystack Plans/Subscriptions: we store the reusable authorization_code from the first charge and charge it ourselves.
- New tables (RLS on, owner can read own rows, admin all, writes only via security definer functions or service role):
  - business_subscriptions: owner_id, listing_id, tier (first/extra), interval (month/year), amount_cents, status (awaiting_payment, active, past_due, locked, cancelling, cancelled), current_period_start/end, next_charge_at, retry_count, last_retry_at, paystack_customer_code, authorization_code (never exposed to browser via a column-limited view/RPC), cancel_at, created_at, updated_at.
  - payments: owner_id, subscription_id, kind (subscription, post, featuring), item_id, amount_cents, currency ZAR, status (pending, paid, failed, refunded, partly_refunded), reference unique (derived: sub-<id>-<period>, post-<id>, feat-<id>), paystack_transaction_id, refunded_cents, paid_at, receipt_sent_at, created_at.
- Existing tables: portal post submissions and feature_requests gain/use payment_status (awaiting_payment -> paid -> refunded); admin queues show only paid rows. submit functions keep billing logic; included post needs no payment.
- business_access_allowed() extended: also requires an active/cancelling/past_due (within grace) subscription for that listing; locked shows the Payment Needed page.
- Edge functions: paystack-checkout (signed-in, validates origin, server computes amount, initialize with reference + metadata), paystack-webhook (verify_jwt=false, signature + verify, idempotent confirm, charge.success / refund.processed), paystack-billing (daily cron, charges due renewals and retries, locks after 7, ends cancelled periods, ends subscriptions locked over 90 days and releases the claim), paystack-card-update (R1 authorization checkout, refunded, swaps authorization_code), paystack-refund (admin only; also called on reject/withdraw/early yearly cancel).
- Emails via app emails (infrastructure exists; scaffold the send function): payment-receipt, payment-failed, refund-issued, claim-approved-choose-plan. Unsubscribe footer is always added by the system.
- Cron: one daily run (1 per day) at 06:00 Johannesburg.
- Tests in src/lib/billing.ts: tier pricing, renewal date (month-end clamp), retry schedule and lock after 7, yearly unused-months refund, featuring total, unstarted-weeks featuring refund, 90-day lock end.
- Memory: save prices and payment rules; AGENTS.md rules for billing module and webhook-only status changes.
