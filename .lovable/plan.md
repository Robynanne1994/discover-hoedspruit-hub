# Tourists Corner page

## What you get

A new public page at /tourists-corner that guests and signed-in users can both open, reached from a "Tourists Corner" row directly under "Local Channels" on the account page and the guest profile page. No other page changes, and the bottom nav stays as it is.

## Where it goes

- Account page, Support section: new row "Tourists Corner" with the MapPinned icon, directly under Local Channels.
- Guest profile page: the same row, directly under Local Channels.
- Two new public addresses with no sign-in needed, like /local-channels:
  - /tourists-corner
  - /tourists-corner/getting-here, a holding page with the shared header, back button and a short "Coming soon" line, until you send that brief.

## The page, top to bottom

Existing styles only: #E6E0CC background, the shared page header with back button, 20px side padding, 44px between sections, 16px card radius, text styles from the shared type tokens, and nav clearance at the bottom.

1. Intro line: "Everything you need for your stay, from getting here to what to tip your ranger."
2. Hero card, full width, 200px tall, with the Upcoming Events dark bottom gradient. White pill "Start here", title "Our Top 10 For First-Timers", meta "Picked by locals". Links to /tourists-corner for now.
3. Eight white tiles, four per row with 4px gaps, matching the home category chips: Getting Here, Kruger Gates, Money & Tips, Health & Safety, Weather, SIM & Data, Open Late, Local Lingo. Getting Here opens the holding page; the other seven stay on /tourists-corner for now.
4. "Plan Your Stay" with View All: a sideways row of 144x192 cards matching the home What's On cards.
   - 1 day / A Day In Hoedspruit / Breakfast to sundowners
   - Indoors / Rainy Day Plan / Long lunches, shops
   - Family / With Kids / Animals, play, easy eats
   - Few hours / Before Your Flight / Close to the airport
5. "Day Trips" with View All: a sideways row of 138px square tiles matching the home listing tiles, ending with the brown View All tile.
   - Blyde River Canyon / no second line for now
   - Panorama Route / Full day out
   - Kruger Self-Drive / no second line for now
6. Eyebrow "Save these numbers", then one white card of three tappable rows that open the phone dialler:
   - Emergency from a mobile / 112
   - Police / 10111
   - Nearest hospital / Hoedspruit Private Hospital, 012 000 1111 (the number on its listing; tell me if it should be different)
7. Eyebrow "Talk like a local", then a white card with three soft cream panels: "Robot · traffic light", "Now-now · soon, more or less", "Braai · a barbecue, but better", and a full-width brown "See All Words" button linking to /tourists-corner for now.

Cards and View All links with no destination yet (hero, Plan Your Stay, Day Trips, both View All links) stay on /tourists-corner.

## Images in admin

A new "Tourists Corner" screen under App Content in the admin menu, with one image slot each for:

- the hero card
- the four Plan Your Stay cards
- the three Day Trips cards

Each slot lets you upload, replace or remove an image and saves straight away. Until a slot has an image, its card shows the warm #F4EFE3 fill used on the home cards.

## Technical details

- New page files: `src/pages/TouristsCorner.tsx` and `src/pages/TouristsCornerGettingHere.tsx`; routes added in `src/App.tsx` beside `/local-channels`, with no auth wrapper.
- Rows added to `helpInfoItems` in `src/pages/MyAccount.tsx` and `supportItems` in `src/pages/MyProfileGuest.tsx`.
- Page content (titles, pills, meta lines, links, phone numbers, image slot keys) lives in a new `src/lib/touristsCorner.ts`, so the page and the admin screen share one list. A small test covers the dialler links and that every card has an image slot key.
- Card visuals reuse the values in `HomeWhatsOn.tsx` (144px wide, the same gradient), `HomeListings.tsx` (138px tile, View All tile), `HomeCategoryChips.tsx` and `HomeSectionHead.tsx`.
- Images are stored as one `site_content` row, section `tourists-corner`, holding a map of slot key to image URL. That table is already readable by everyone and writable by admins only, so no database change is needed. Uploads follow the existing homepage card editor's upload pattern.
- New admin page `src/pages/admin/AdminTouristsCorner.tsx` at `/admin/tourists-corner`, added to the App Content group in the admin sidebar.
- Checks: browser check at 393px as a guest (page opens, rows dial, tiles link) and of the two account rows; admin screen opened without saving a real image.
- Nothing is published.
