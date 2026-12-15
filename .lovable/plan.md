# By Appointment Opening Hours

## Scope
Support **By Appointment** as a case-insensitive, per-day hours value using the existing stored text. No editor, CSV import, database, booking-button or contact-button changes. Do not alter existing listings or publish the app.

## Changes
1. **Recognise the value**
   - Add `isByAppointment()` beside `isAlwaysOpen()` in `src/lib/openHours.ts`.
   - Treat an appointment day as neither open nor closed.
   - Apply the recognition to primary hours, additional schedules and special-date overrides through their existing reading paths. Leave ordinary time ranges, Always Open, overnight handling and special-date precedence unchanged.

2. **Cards and listing page**
   - Add an appointment state to `listingCardHours`, labelled exactly **By Appointment**, without an opening or closing time.
   - Use the existing muted neutral colour for its label and dot. Category cards and saved listing cards share `listingStatus`, so both receive the same treatment.
   - Add the same neutral state to the listing header, Hours-tab status line and schedule dots.
   - Display **By Appointment** on applicable weekday and special-date rows with the same muted treatment as Closed, retaining the existing Today highlight.
   - Keep each surface's existing schedule selection: cards use the first populated schedule; the listing page continues to lead with an open schedule when one exists. Normal days on mixed listings remain unchanged.

3. **Filters and ordering**
   - Keep Open Now and Closed Now as explicit state matches, excluding appointment days from both; All continues to include them.
   - Verify category counts and results, including searches, use the same hours matching rule. Keep the Explore Open Now check from treating an appointment schedule as open, without changing how multiple schedules are considered there.
   - Use **open → By Appointment → closed** wherever an existing open-status ordering is used, preserving unknown-hours handling and other ordering priorities.
   - The category page currently has name, distance, rating and featured/default ordering, not an open-status sort. Do not add a new sort option or replace those orders.

## Verification
- Update `src/lib/listingCardHours.test.ts` with separate checks for:
  - An appointment day excluded from Open Now.
  - An appointment day excluded from Closed Now and retained under All.
  - Mon–Fri 08:00–17:00, Saturday By Appointment, Sunday Closed retaining the correct state on each kind of day.
  - The card status result carrying the appointment state and exact label.
  - Case-insensitive recognition, additional-hours support and a special-date appointment override.
- Add focused helper tests in `openHours.test.ts`; retain the existing Always Open, overnight and multi-schedule regression tests.
- Run the relevant hours tests, including existing special-hours tests.
- Check cards, filters, the listing header and Hours tab in the preview at phone and desktop sizes using temporary browser-only fixtures, without writing listing data.
- Append completion to `roadmap.md` without removing any entries, and update the shared-hours architecture rule if needed.

## Technical Notes
The listing detail page currently calculates its own status and treats unparsed non-empty hours text as open. Add an explicit appointment check before that fallback rather than changing the behaviour of other stored text. Pass the supplied test date through to `getHoursSchedules` in `listingCardHours` so special-date test fixtures use the same date as the status calculation.
