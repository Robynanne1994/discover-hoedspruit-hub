# Business Portal Step 4: Featuring

Hidden behind the business features switch, web only, blocked in the phone app (same BusinessGate as steps 1 to 3). With the switch off, nothing new shows for normal users: paid featuring only affects the app once an admin has approved a booking, and no booking can be made while the switch is off.

## What a business can feature

| Item | Where it can be featured |
|---|---|
| Claimed listing | Home page, or one of the listing's own categories |
| Live event | Events page |
| Live occasion | Events page |
| Live special | Specials page |

One booking = one item, one place, one or more whole weeks (Monday to Sunday, Johannesburg dates). R250 per week, total shown before sending. The earliest bookable week is next Monday.

## Places per week

- 10 paid places per place per week (each category, home, events, specials), all for sale.
- On top of the 10, up to 2 of Robyn's manual featured picks show in each place. The manual Featured switch keeps working and never uses up a paid place.
- Only weeks where the item is still live can be booked: no week starting after an event's end date, or a special's or occasion's end date. The weeks picker greys these out and labels them "After it ends".
- When a chosen week is full, the form says so and offers the next free week.
- Pending, awaiting-payment and approved bookings all hold a place; rejected and withdrawn ones free it.

## Request flow

```text
Business sends request -> Pending (awaiting payment, price shown)
Admin approves -> Approved (shows automatically on booked weeks)
Admin rejects (with note) -> Rejected
Business can withdraw while pending
Not approved by the end of its first Monday (Johannesburg) -> Expired (places freed)
```

No checkout. Every request shows "Awaiting payment" with its R250 x weeks total. Admin marks it approved or rejected.

## Showing featured items

- During an approved week, the item goes to the top of that place, after Robyn's manual featured items, with a small "Featured" label.
- It starts on the Monday and stops after the Sunday on its own; nothing needs switching off.
- Search results are never changed by paid featuring (search keeps using only the manual switch, as today).
- The "Featured" label uses existing brand tokens (cream chip, dark brown text).

## Portal

- Business home: a "Feature" row in the Manage card, opening a Featuring page for that listing.
- Each live post card (approved and live event, special or occasion): a "Feature" action opening the same form preset to that item.
- Featuring page: form (item, place, weeks picker showing full weeks greyed with next free week suggested, total price), then "My Featuring" cards with weeks, place, status and price. Pending ones can be withdrawn with a confirm.

## Admin

New "Featuring" page in the admin nav:
- Requests tab: pending first, each row opens a dialog with business, item, place, weeks, price, Approve / Reject with note.
- Calendar tab: pick a week, see each place with "x of y booked" and the booked items.

## Technical details

- Reuse `feature_requests` (0 rows today). Add columns: `listing_id` (the claimed listing), `placement` text (`home`, `category`, `events`, `specials`), `category_id` uuid null, `weeks` int, `price_cents` int default 25000 per week, `updated_at`. Keep `feature_start` (a Monday) and `feature_end` (a Sunday), `status` (`pending`, `approved`, `rejected`, `withdrawn`, `expired`), `payment_status` default `awaiting_payment`, `admin_note`. Unused `pending_id` and `payment_intent_id` left alone. Indexes on `(placement, category_id, feature_start, feature_end)` and `listing_id`.
- Drop the existing owner INSERT policy so writes go only through functions (matches the portal posts rule); owners keep SELECT of their own rows; admins keep ALL.
- Capacity of 10 paid places per placement per week held as one constant in a function; manual `is_featured` rows are not counted.
- Functions (SECURITY DEFINER, checks `business_access_allowed()` and `business_can_manage(listing_id)`):
  - `feature_availability(placement, category_id, from_week, weeks_ahead)` returns per week booked and free counts.
  - `submit_feature_request(listing_id, item_type, item_id, placement, category_id, start_monday, weeks)`: validates item belongs to the listing and is live, placement matches item type, category is one of the listing's categories, start is next Monday or later (never the current week), every week has a free paid place (row lock per placement to stop double booking), then inserts.
  - `withdraw_feature_request(id)` while pending.
  - Expiry: `expire_feature_requests()` marks pending rows whose `feature_start` is before today (Johannesburg) as expired, so the request can still be approved during its first Monday; run by a daily cron just after Johannesburg midnight, and also checked inside availability and approval so a stale pending row never holds a place.
  - Live-window check: submit rejects any week whose Monday is after the item's end date (events `end_date` or `start_date`, specials `valid_until`, occasions `end_date`/`show_until`); `feature_availability` returns a per-week `after_end` flag for the picker.
  - `admin_resolve_feature_request(id, approve, note)`; rejects approval if a week became over capacity.
  - `my_feature_requests(listing_id)`.
  - `active_paid_features(placement, category_id)` readable by anon: returns item ids approved for the current Johannesburg date, empty when the business switch is off.
- Frontend: `src/lib/featuring.ts` (week maths, price, next free week, status labels) with tests; `useActivePaidFeatures` hook; extend `featuredFirst` to accept a paid id set ranked after manual featured, capping manual picks at 2 per place in those rows; apply on Home rows, CategoryPage default sort, Events and Specials pages only, never Search. Shared `FeaturedLabel` chip.
- Portal: `BusinessFeaturing.tsx` route `/business/listing/:id/featuring` inside BusinessGate; Feature action in `PortalPostsSection` for live posts; row on `BusinessHome`.
- Admin: `AdminFeaturing.tsx` with Requests and Calendar tabs, nav item and route.
- Full SQL of every function shown for approval before running. AGENTS.md rules, roadmap and memory updated. Not published.
