# Business Portal Payments: South African Consumer Law Update

Test mode only. Everything stays behind the business features switch, web only, blocked in the phone app. Normal users see no change.

## 1. Yearly plans no longer renew for another year
- A yearly plan is never charged for a second year automatically.
- About 2 months before the year ends, the business gets an email with the end date and its options: renew for another year, move to monthly, or cancel. It is sent 45 business days before the end date, which sits inside your 40 to 80 business day window. Business days skip weekends and South African public holidays, using the holiday rules the app already has.
- If the daily run misses that day, the email still goes out on the next run, as long as it is still at least 40 business days before the end. It is only sent once per year.
- Plan & Billing gets a "Renew Yearly" choice during the last part of the year. Choosing it pays the next year on the end date.
- If they do nothing, the plan moves to monthly at their monthly price (R299 first listing, R199 extra) on the day after the year ends, charged from the saved card, with the usual receipt. A failed charge follows the existing 7 daily retries and lock rules.

## 2. Yearly early cancel
- Access runs to whichever is later: the end of the current plan month, or 20 business days after they cancel.
- Every full plan month after that date is refunded through Paystack, with the refund email.
- Monthly cancel stays as now: access to the end of the paid month, no refund.

## 3. Ending a plan yourself for a false claim or broken Community Guidelines
- On the admin Payments page, the plans table gets an "End Plan" action with a reason: False claim, or Broken Community Guidelines.
- Yearly: refund the unused full months minus one month (never below zero). Monthly: no refund.
- The plan ends straight away and the listing goes back to a basic listing. Nothing is deleted. The business gets an email saying the plan was ended and any refund amount.

## 4. Required cooling-off tick box
- On Plan & Billing, Pay Now stays disabled until this box is ticked: "I want my plan to start now. I understand this ends my 7-day cooling-off right."
- Applies to every plan payment: first payment, renewing yearly, and paying what is owed.
- The date and time they ticked it is saved on the payment and on the plan. The server refuses a plan checkout without it.

## 5. Plain-words rules next to Pay Now
A short card beside Pay Now on Plan & Billing:
- Monthly: renews each month on the day you first paid. Cancel any time and you keep access to the end of the month you paid for. No refunds for part months.
- Yearly: does not renew for another year by itself. We email you about 2 months before it ends. If you don't renew yearly, you move to monthly at R299 (or R199 for an extra listing).
- Cancelling yearly early: you keep access until the end of your current month or 20 business days after you cancel, whichever is later, and every full month after that is refunded.
- If we end your plan for a false claim or breaking the Community Guidelines, yearly plans get the unused full months back minus one month. Monthly plans get no refund.

Prices and wording follow British spelling and the design system.

## Technical details
- `_shared/billingRules.ts`: add `addBusinessDays`/`businessDaysBetween` (share the SA holiday logic by moving the pure calculation into `_shared`, re-exported from `src/lib/southAfricaHolidays.ts`), `yearEndNoticeDue(periodEnd, today, sentAt)` (send at ≤45 and ≥40 business days), rewrite `yearlyCancel` for the later-of rule, add `adminEndRefund(interval, amount, periodStart, anchor, today)` = unused full months minus one. Tests in `billing.test.ts` for each rule.
- Migration: `business_subscriptions` add `year_end_notice_sent_at timestamptz`, `renew_yearly boolean default false`, `cooling_off_waived_at timestamptz`, `end_reason text`; `payments` add `cooling_off_waived_at timestamptz`. Add `admin_end` handling through the existing admin-only path (no business write access, status still only by webhook or admin).
- `paystack-billing` daily run: send the year-end notice; at a yearly period end, charge yearly if `renew_yearly`, otherwise switch to monthly tier price and charge. Remove yearly from the normal renewal-at-same-interval path.
- `paystack-portal`: `start_plan` and pay-owed require `cooling_off_ack: true` and store the timestamp; new `renew_yearly` action; `cancel_plan` uses the new yearly rule.
- `paystack-billing` admin action `end_plan` with reason, refunding via `processRefunds`.
- Emails: `year-end-notice` and `plan-ended-by-admin` via the existing `business-notice` template.
- Frontend: `BusinessPlan` tick box, rules card, Renew Yearly; `AdminPayments` End Plan dialog. Update the payments memory note, roadmap and AGENTS billing rule.
