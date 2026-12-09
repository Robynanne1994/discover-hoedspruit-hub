# Occasions on the Events page

Only `src/pages/Events.tsx` (plus small new helper modules and tests) changes. The event detail page and everything else stay untouched. The Events tab keeps today's look and behaviour exactly.

## 1. Tabs
- Three tabs under the header, above the date pills: All | Events | Occasions, using the event detail page tab style (shared `tab` style, flex:1 nowrap inside an overflow-x auto nav).
- All is the default and mixes events and occasions by date. Events behaves exactly as today. Occasions shows occasions only.
- Tab kept in the page address (`?tab=events|occasions`, All = no param), so Back keeps it.
- Occasions are fetched as active rows whose Show Until has not passed (reusing `occasionVisibility`). With none, the Occasions tab is hidden and All shows events only; it returns by itself.
- Under the Occasions tab only, a muted body line: "Special menus, set lunches and one-off things to book at local spots."

## 2. Occasion list card
- Same size, image, fonts, ROW_* rows and price pill as the event list card.
- Tag pill shows the first tag, in #715A3D (events keep #423324).
- Rows: title, date, time (or "Multiple times" when it has time slots), location.
- Booking deadline line in bold #715A3D: "Book by 15 Dec" while open, "Bookings closed" once passed (reusing the booking-closed rule in `occasionDetail`).
- Price pill from price. Tapping opens /occasions/:id.
- Image: the occasion's card image, with the same fallback chain events use.

## 3. Poster cards
- Featured and Happening Soon reuse the event poster card; occasions get a small "OCCASION" pill top-left on the image, in the list card tag pill style (#423324).

## 4. Filters and sections
- Date pills, search, price and booking filters apply to both; counts include occasions on All and Occasions.
- Duration, recurrence and time of day apply to events only and are hidden in the drawer on the Occasions tab.
- Category uses occasion tags on the Occasions tab.
- Featured: All merges featured occasions with featured events; Occasions shows featured occasions only.
- Happening Soon: All includes the soonest occasions; Occasions shows soonest occasions only.
- Month groups work the same for occasions.
- Empty state on the Occasions tab: "No occasions match your filters."

## Technical details
- New `src/lib/occasionListing.ts`: maps an occasion to its sort date, date/time lines, first tag, deadline label, and price/booking/date/tag/search matching and counts, with tests, so drawer counts and results agree.
- Occasion items carry a `_kind: "occasion"` marker so the shared list, grouping (`buildEventGroups`) and carousels can mix both kinds; events-only filters skip occasion items.
- Card image fallback: card image column, then image_url, through the existing image fallback helper.
- AGENTS.md gets one rule pointing to `occasionListing`.
- Check in the browser on all three tabs, including filter counts and a hidden-tab case.
