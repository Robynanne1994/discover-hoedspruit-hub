# Event prices: From, Currency and Amount

Events only. Specials, occasions and listings are not touched. Nothing is published.

## What I checked first

- The app shows `events.price` exactly as stored, so "From ± R63,800" and "R25,000" display as written. The Free and Paid filters keep working.
- No notification is sent when an event's price changes today. Notifications only go out when an event is added or switched to Active. That stays true.
- Frankfurter responds and returns all four currencies (rates dated 22 Dec 2026). At that rate USD 3,595 reads "From ± R64,200".
- 227 events in total:
  - 183 are plain rand or Free with no foreign currency in the notes (85 "R…", 56 "From R…", 42 "Free"). These get filled in.
  - 26 have no price. Left alone.
  - 16 mention a foreign currency in Price Notes (10 current or upcoming, 6 past). Not filled in; listed for you.
  - 2 have wording that is not a price (for example "Enquire Pricing Through Host"). Left alone and listed.
- Every existing rand price is already in the exact style the new rule writes (no spaces, commas in thousands, no cents), so filling in should not alter any text. I will still prove that before saving (see Stage B).
- Today, uploading an events sheet with no price column blanks the price. This plan fixes that.

## 1. New event fields

- `price_prefix`: "From" or blank
- `price_currency`: ZAR, USD, GBP, EUR or CHF
- `price_amount`: number only, zero or more
- The database refuses an amount without a currency, an unknown currency, or a prefix other than "From".

## 2. Price text filled in on every save

One backend rule writes `events.price` whenever an event is saved, from any screen or sheet:

| Fields | Price text |
|---|---|
| ZAR 550, From | From R550 |
| ZAR 25000 | R25,000 |
| Amount 0 (any currency) | Free |
| USD 3595, From | From ± R64,200 (converted at the saved rate) |
| Amount cleared | Price cleared |
| Amount never filled in | Price left as it is |

- Converted prices round to the nearest R100, or the nearest R10 when under R1,000.
- If a foreign amount is saved before any rate exists, the price text is left as it is rather than guessed.
- Portal posts and submissions keep working as now: they have no amount, so their typed price is left alone.

## 3. Exchange rates

- A new saved rates list (rand per 1 USD, GBP, EUR, CHF, with the rate date).
- One daily job at 20:11 South African time, after Frankfurter's daily update:
  1. Fetch the four rates. If the fetch fails, or a rate is missing, zero, or wildly different from the last one, stop and keep the saved rates and prices.
  2. Save the rates.
  3. Recalculate foreign-currency events that end today or later (South African date), plus undated ones. Past events are skipped.
  4. Save an event only when its price text actually differs.
- No notifications: the update changes only the price, never the Active switch.

## 4. Web admin

- In the add form (`AdminEvents`) and the edit form (`EventEditDialog`), the Price box becomes three controls in one row: From (blank or From), Currency (ZAR, USD, GBP, EUR, CHF), Amount (numbers only).
- Under them, "App will show: From ± R64,200". The preview asks the backend's own rule, so it cannot disagree with what gets saved.
- For an event not yet filled in, the preview shows its current price text and says it stays until an amount is entered.
- Price Notes unchanged. Existing form styles reused.

## 5. CSV import, export and template

- `price` is replaced by `price_prefix`, `price_currency`, `price_amount`, in that order, in the same position.
- Old sheets with a `price` column still work: "Free", "R150" and "From R550" are read into the new fields; any other wording is saved as typed text.
- If a sheet has none of the price columns, prices are not touched at all.
- Clear row errors, with the row number, for: a currency outside the five, an amount that is not a plain number (for example "R550" or "1,5k"), an amount with no currency, or a prefix other than From.
- Exports of events not yet filled in show the three columns blank; re-uploading that sheet leaves their price text alone.

## 6. Existing events

- Fill in the 183 rand and Free events (Stage B).
- Skip the 16 with a foreign currency in Price Notes and the 2 with non-price wording. I will give you the full list (title, dates, current price, notes) as a file to check.

## 7. Order of work

**Stage A, after you approve this plan**
1. Show you the SQL, then run it: a backup copy of every event's price (and price notes) with the date taken, the three new fields, the rates list, and the price rule. No event changes at this point, because no event has an amount yet.
2. Add a "put prices back" routine that restores every price from the backup and clears the new fields.
3. Build the admin forms and CSV changes, with tests.
4. Load today's rates once by hand. The daily update stays off until Stage B.
5. Fill in one event only: "Awaken the Wild Yoga & Safari Retreat" (16 to 22 Aug 2027), as From, USD, 3595. Its price changes from "From R63,800" to about "From ± R64,200".
6. Stop. You check it on your phone in the live app.

**Stage B, only after you say the test is fine**
7. You publish the web admin. I do not publish anything myself. I wait until you confirm that it is published and that you have checked the new price fields in the add and edit forms and the import page. Nothing else in Stage B starts before that.
8. Dry run: compare the new price text with the current text for all 183. Any that would differ are skipped and shown to you.
9. Show the SQL, then fill in the rest.
10. Switch on the daily update.
11. Give you the list of skipped events.

## To be aware of

- Once an event has an amount, a price typed in the old admin or uploaded from an old import page is ignored. During Stage A that affects the test event only. This is why step 7 comes first in Stage B: the new admin must be live before the other events are filled in.
- The backup and the SQL run on the one live backend, which the phone app reads. That is why Stage A changes one event only.

## Technical details

- Migration: `event_price_backups` (event_id, price, price_notes, backed_up_at; RLS on, no client access), `event_exchange_rates` (currency PK, zar_per_unit, rate_date, fetched_at; RLS on, no client access), three nullable columns on `events` with CHECK constraints, `event_price_text(prefix, currency, amount)` (stable, security definer, fixed search_path; also used by the admin preview via RPC, execute for authenticated only), a BEFORE INSERT OR UPDATE trigger `sync_event_price`, `refresh_foreign_event_prices()` and `restore_event_prices_from_backup()` (service role only).
- Trigger: amount set → write text; amount went from set to blank and the caller did not supply a new text → null; otherwise untouched.
- Edge function `refresh-event-prices` using `authenticateCronRequest`, calling `https://api.frankfurter.dev/v1/latest?base=ZAR&symbols=USD,GBP,EUR,CHF` and inverting; managed schedule `11 18 * * *` created in Stage B only.
- Backfill is a data-only statement run after approval, not a migration.

## Files

- New: `src/lib/eventPriceFields.ts` and its test (options, validation, legacy price parsing, CSV cells), `src/components/admin/EventPriceFields.tsx` (shared by both forms), `supabase/functions/refresh-event-prices/index.ts`, one migration.
- Changed: `src/pages/admin/AdminEvents.tsx`, `src/components/admin/EventEditDialog.tsx`, `src/pages/admin/AdminEventsImport.tsx`, `roadmap.md`, `AGENTS.md`, events memory notes.
- Regenerated automatically: `src/integrations/supabase/types.ts`.
- Not changed: `Events.tsx`, `EventDetail.tsx`, `eventPrice.ts`, anything for specials, occasions or listings.
