# Listing Page Info Card

Replace the lines between the listing title and the tab row with one white info card of up to three tappable rows, as set out in the brief. The image, top buttons, category label, title, tabs and everything below the tabs stay exactly as they are.

## What comes out

- The "Open Now · Closes at 21:00" line, with its schedule name
- The "· [Holiday] — hours might differ" note
- The rating and "Favourited (N)" line (the count is no longer shown, but its code stays in place for the heart button later)
- The "1.2km from Town" line

## The card

- White, 20px corners, 1px #ECE7E1 border, shadow 0 6px 24px rgba(28,25,23,0.08), clipped corners
- 16px from each screen edge, 16px under the title, 16px above the tabs
- Rows split by 1px #ECE7E1 lines, none under the last row
- Each row is one button: 13px 16px padding, 14px gap, centred
  - Left: 38px tile, 12px corners, 19px outline icon
  - Middle: title 15px bold, subtitle 13px #6B6460
  - Right: action word 13.5px semi-bold muted grey, then a chevron
- Every word capitalised, with "km" kept lower case

```text
+--------------------------------------------+
| [clock]  Open Now                 Hours  > |
|          Closes At 21:00                   |
|--------------------------------------------|
| [star]   4.3 Rating                Read  > |
|          From 1,082 Google Reviews         |
|--------------------------------------------|
| [pin]    1.2 km From Town           Map  > |
|          R527, Hoedspruit                  |
+--------------------------------------------+
```

## Row 1: Hours

- Clock on #E6F4EC, icon #1F7A45
- Title in green #1F7A45 when open: "Open Now", or "Closes Soon" in the last hour
- Title in the existing muted red when closed: "Closed Now", or "Opens Soon" in the hour before opening
- Subtitle "Closes At 21:00" when open, "Opens At 08:00" when closed (with "Tomorrow" or the weekday when it is not today, as now)
- Action "Hours", opens the Hours tab

## Row 2: Rating

- Star on #FEF6E0, icon #C98A0B
- "4.3 Rating", then "From 1,082 Google Reviews"
- Action "Read", opens the Google reviews link in a new tab
- Hidden when the listing has no rating

## Row 3: Location

- Pin on brand cream #F5F0E8, icon brand brown #423324
- "1.2 km From Town", then the listing's address or area
- Action "Map", opens the Location tab

## Public holiday

Uses the existing South African holiday check. Only Row 1 changes.

- Row background #FFFBF4, tile #FDF3E4, clock #B45309
- Title "Hours Might Differ Today" in #8A4406
- Subtitle "[Holiday Name] · Usually Open Till 21:00", or "Usually Closed" when that weekday is normally closed
- Action "Ask", opens the listing's WhatsApp, or Call when there is no WhatsApp
- When the listing has special-date hours covering today, the normal green or red Row 1 shows with those hours instead

## Cases the brief does not spell out

These are my choices; tell me if you want any changed.

- "Soon" means within 60 minutes of opening or closing.
- Always Open: "Open Now" with "Never Closes". By Appointment: "By Appointment" in muted grey with no subtitle. Temporarily Closed: "Temporarily Closed" in muted red.
- A listing with several sets of hours keeps today's rule (the open set leads) and names the set in the subtitle: "Restaurant · Closes At 21:00".
- No hours saved: Row 1 is hidden.
- Rating with no review count: subtitle reads "Google Reviews". No reviews link: the row shows without an action word and does nothing on tap.
- Location with no distance: title reads "Location" with the address below. No distance and no address: Row 3 is hidden.
- Holiday with neither WhatsApp nor phone: action reads "Hours" and opens the Hours tab.
- No rows at all: no card, and the title sits above the tabs as usual.
- Clock times stay in the 24-hour form this header already uses.

## Colours

Only the green (hours) and amber (rating and public holiday) colours are new. I will record them in the design system as info-card-only exceptions so they are not reused elsewhere. The Location row uses existing brand colours, so no blue-grey is added.

## Small phones

At 320px the middle text wraps onto extra lines and the tile stays square. The action word and chevron are fixed-width and never wrap or shrink.

## Technical details

- New `src/lib/listingInfoCard.ts`: pure functions that turn open status, holiday, special-date cover, rating, distance and address into row data (title, subtitle, tone, action, target). The "soon" window and holiday rules live here.
- New `src/lib/listingInfoCard.test.ts`: open, closes soon, closed, opens soon, holiday open day, holiday closed day, holiday with confirmed hours, WhatsApp then Call fallback, rating hidden, thousands comma, location fallbacks.
- New `src/components/listing/ListingInfoCard.tsx`: presentational card; "km" in a span exempt from capitalising.
- `src/pages/ListingDetail.tsx`: remove the status line, rating/favourited row and distance row from the title sheet; render the card with -4px side margins inside the 20px sheet; pass `setTab` for Hours and Location. `computeOpenStatus` gains minutes-until-change so "soon" can be judged; the Hours tab's own status line is untouched. The favourite-count hook and its query stay in the page, unused for now.
- Checks: tests, then the preview at 393px and 320px on a restaurant listing, with a browser-only fixture for the holiday state. No data changes.
- Update the listing detail memory, the design document's colour note, and the roadmap (nothing removed).
