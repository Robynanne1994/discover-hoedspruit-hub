# 24-hour time everywhere in the app

Nothing is built until you approve, and nothing is published. No data is changed by this plan.

## The rule

- Every time the app formats is HH:MM, 24-hour, with a leading zero and no AM or PM: 09:00, 16:00, 21:30. Midnight is 00:00.
- Ranges use a spaced hyphen: "09:00 - 16:00".
- The words around the time stay as they are.
- "Late", "Closed", "Always Open", "By Appointment" and "Multiple times" are words, not times, and stay as they are.

## My recommendation for category page cards

Keep "Closes 21:00" and "Opens 08:00" without "at". The card footer has to fit "Open · Closes 21:00" or "Closed · Opens 08:00 Mon" on one line beside the status dot, and the Opening Hours line on the listing page already uses the same short form. The info card keeps its fuller sentence "Closes at 21:30" because it has the room. So: short form on cards and the Opening Hours line, "at" form on the info card only.

## Every place that changes

| Where | Today | After |
|---|---|---|
| Category page listing cards | "Closes 9PM", "Opens 7:30AM", "Opens 8AM Mon" | "Closes 21:00", "Opens 07:30", "Opens 08:00 Mon" |
| Saved listing cards | "Closes 9:00PM" style | "Closes 21:00" |
| Listing page info card | "Closes at 21:30", but a single-digit hour shows as "Opens at 8:00" | "Closes at 21:30", "Opens at 08:00", "Opens at 08:00 tomorrow" |
| Listing page Opening Hours line | "Closes 9:30PM", "Opens 8:00AM Tomorrow" | "Closes 21:30", "Opens 08:00 Tomorrow" |
| Listing page hours table | Stored text with a long dash: "08:00 – 17:00" | "08:00 - 17:00"; split days read "08:00 - 13:00, 14:00 - 17:00"; a stray "8:00" gains its zero |
| Special and holiday hours cards | "09:00 – 12:00" | "09:00 - 12:00" |
| Listing page Events and Occasions tabs | "4:00 PM" | "16:00" |
| Events page list rows and poster cards | "4:00 PM" | "16:00" |
| Event detail page (time row, next date, each performance) | "4:00 PM", "4:00 PM – 6:00 PM" | "16:00", "16:00 - 18:00"; "Late" stays |
| Occasion detail page | "12:00 PM" | "12:00"; "Late" stays; booking slots already read "12:00 - 15:00" |
| Home Upcoming Events cards | "4:00 PM · The Black Chilli Eatery" | "16:00 · The Black Chilli Eatery" |
| Saved events and occasions | "Fri 18 Dec · 4:00PM" | "Fri 18 Dec · 16:00" |

Checked and already 24-hour, or showing no times, so no change:

- Fuel Stations and ATMs: no times shown.
- Specials cards and special detail pages: the app formats dates only. Any time you see there is typed text (see the data list below).
- Notifications and push messages: no times are formatted; they show "2h ago" style ages and dates.
- Business portal: the hours selectors and post times are already 24-hour.
- Admin: timestamps (reports, payments, edits, users) are already 24-hour. The Start Time and End Time boxes in the event and occasion editors are the browser's own time picker, which follows your device's clock setting; I cannot force that, and it stores 24-hour either way.
- Explore quick filter results, search results and Tourists Corner: no open or closing times shown.

## One shared helper

A new `clockTime` module becomes the only place that turns a stored time into display text:

- one time: "7:30", "07:30", "7.30", "19:00:00" all become "07:30" or "19:00"
- a range of two times: "09:00 - 16:00"
- a whole hours cell: every time inside is normalised and separators tidied, words left alone
- anything it cannot read is returned exactly as typed, never blanked

The five separate AM/PM formatters in the app today are removed and every screen above calls the helper. Tests cover midnight, noon, single-digit hours, dotted times, seconds, split days, "Late", "Closed" and unreadable text.

## Typed times in your data (not changed, for you to fix in your sheets)

I searched every text field on listings, events, occasions, specials, local channels, fuel stations and ATMs for typed AM/PM times. Opening hours, special hours, event times and occasion slots are all stored 24-hour already. The typed ones are:

Specials, card text (3):
- Conservation Tour & Return Transfer: "2PM Town Pickup"
- Free 45-Min Guided Recovery Trial: "9AM-1PM Slots"
- Free Coffee with Car Wash: "7-8AM Drop-Off"

Specials, terms (8):
- Black Friday Cheetah Focus Tour: "3PM tour", "2PM to 2:15PM"
- Conservation Tour & Return Transfer: "3PM tour", "2PM to 2:15PM"
- Tall Cappuccino & Giant Muffin Special: "7:30-9AM"
- Free 45-Min Guided Recovery Trial: "Saturdays 9AM-1PM"
- Buy 1 Cocktail; Get 1 Free: "4-7PM"
- Free Coffee with Car Wash: "between 7AM & 8AM"
- Pensioners Tuesdays: 25% Off Meals: "10:30AM to 7PM"
- 10% Off All Massages: "8AM - 8:30PM"

Listings, custom rows (8):
- Seventh-Day Adventist Church Hoedspruit: "Saturday 9AM"
- Hoedspruit Community Church: "Every Sunday at 9AM"
- The Lighthouse Church: "Sunday 9AM"
- Body Language Dance Studio: "Wednesdays - 5-6PM"
- Barefoot Dance Academy: "Mondays 5-6PM", "Thursdays 5-6PM"
- Mirage Restaurant @ Radisson Safari Hotel: "Breakfast: 6:30-10AM; Lunch: 12:30-3PM; Dinner: 6:30-10PM"
- Moholoholo Wildlife Rehabilitation Centre: "Morning Tour: 9:30AM, Afternoon Tour: 3PM"
- Jessica the Hippo: "8:45AM", "9:45AM", "13:45PM" (that last one is also a typo)

Occasions, notes (1):
- Christmas Lunch at Moholoholo Ya Mati: "Arrive 12PM for a 12:30PM start"

Too many to print here in full (the plan has a length limit), so counts only:
- Events: notes 46, description 11, what's included 2, price notes 1
- Listings: Good to Know 29, long description 26
- Specials: description 24

That is 159 entries in total. As the first step when building, I will give you one spreadsheet listing all 159: record, field and the exact text around each time, so nothing is left out.

One separate typo found in opening hours: Dr HJ Shivambu Medi-Centre, Tuesday, reads "08:00 - 17:000".

## Files I will touch

- `src/lib/clockTime.ts` and `src/lib/clockTime.test.ts` (new): the shared helper and its tests.
- `src/lib/openHours.ts`: old AM/PM formatter removed.
- `src/lib/listingCardHours.ts`: card "Opens" and "Closes" lines.
- `src/lib/listingInfoCard.ts`: leading zero on info card times.
- `src/lib/eventDates.ts`: event time formatter.
- `src/pages/ListingDetail.tsx`: Opening Hours line, hours table, special hours cards, Events and Occasions tabs.
- `src/components/profile/SavedCard.tsx`: saved listing, event and occasion times.
- `src/pages/Events.tsx`, `src/pages/EventDetail.tsx`, `src/pages/OccasionDetail.tsx`, `src/components/home/HomeWhatsOn.tsx`: event and occasion times.
- Tests updated: `src/lib/openHours.test.ts`, `src/lib/listingCardHours.test.ts`, `src/lib/listingInfoCard.test.ts`, `src/lib/occasionListing.test.ts`, and `src/lib/eventLive.test.ts` if it asserts on a formatted time.
- `roadmap.md` (new Done entry, existing entries kept), one architecture rule line, and the Open/Closed Bar project note, which currently records the AM/PM wording.
- A spreadsheet of the typed times in your Files. No app data is edited.

## Checks before I report back

- A category page, Saved, a listing with split hours, one with special hours, one closed until another day: all 24-hour, status still on one line at 320px.
- Events page, an event with an end time, one ending "Late", one with several performances, an occasion with slots, and Home.
- A search of the code confirming no AM/PM formatter remains.
- All related tests and the build pass.
