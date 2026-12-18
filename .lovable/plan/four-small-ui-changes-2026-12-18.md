# Four small UI changes

Nothing is built until you approve. Nothing will be published.

## 1. Explore: Open Now becomes a switch

- Remove "Open Now" from the Quick Filters chips, leaving Saved, Child-Friendly, Pet-Friendly and Wheelchair Accessible.
- Add an Open Now switch on its own line under the chips, 20px from the left edge and 14px below the chip row.
- Move the category page's switch into one shared piece used by both pages, so the size, 12px weight 500 label, gap and brown "on" track are identical and cannot drift. The category page switch looks and behaves exactly as it does today.
- Filtering is unchanged: when on, results show only listings that are open now. The results heading still reads "Open Now", joined with any chips (for example "Open Now + Saved").

## 2. Sentence case in meta lines

Listing page info card:

- "Closes At 21:30" becomes "Closes at 21:30"
- "Opens At 08:00" becomes "Opens at 08:00"
- "Opens At 08:00 Tomorrow" becomes "Opens at 08:00 tomorrow" (weekday names such as "Mon" keep their capital)
- "2.1 km From Town" becomes "2.1 km from town"

The info card currently forces a capital on every word, which would undo these. That rule stays for addresses and schedule names, and these fixed lines are exempted in the same way "km" already is.

Checked elsewhere: Fuel Stations already reads "0.2km from town" and the category filter chip already reads "Max 5km from town", so they need no change. Titles stay Title Case: "Open Now", "Closes Soon", "Closed Now", "Opens Soon", "By Appointment", "Location".

Left as they are unless you say otherwise: "Never Closes", "Usually Closed" and "From 120 Google Reviews".

## 3. Explore: no duplicate Emergency Services card

- Leave Emergency Services out of the All Categories grid and list when nobody is searching. Its big card at the top is untouched.
- The "X Categories" count uses the cards actually shown, so it will read 23 with today's data. The listings total next to it is unchanged.
- While a search term is typed, Emergency Services still appears in the results as it does now.
- This reverses the saved note that Emergency Services must repeat in the full list and that you expect 24 categories. I will update that note.

## 4. Closing times: no red while open

One shared rule, with the same 60-minute threshold the info card's "Closes Soon" already uses:

- Open, more than 60 minutes left: closing time in muted grey #5F5E52.
- Open, 60 minutes or less left: dark amber #9A5B00 (about 4.7:1 on #F5F0E8 and 5.4:1 on white; I will confirm with a contrast check).
- Open with "Always Open": muted grey.
- Closed: unchanged (red "Closed", green "Opens 8AM").
- Green "Open" word and dot: unchanged.

Every place a listing's open status and closing time are shown today:

| Place | Today | After |
|---|---|---|
| Category page listing cards (shared card footer) | "Closes 9PM" in red #C0392B | grey, or amber in the last hour |
| Saved listings on My Profile and on other people's profiles | "Closes 9PM" in red #C0392B | grey, or amber in the last hour |
| Listing page, line under Opening Hours and the special-hours card | "Closes 9:30PM" in black | grey, or amber in the last hour |
| Listing page info card | "Closes Soon" title in green, time line in grey | "Closes Soon" title in amber; time line stays grey |

Places you listed that show no open status today, so nothing changes there: Explore quick filter results, Explore and home search results, home page rows, and Tourists Corner listing rows.

Other uses of red #C0392B found and left alone, as none are closing times: the "Closed" state on cards, the Emergency Services card, urgent deal countdowns on Specials and saved deals, account form errors, and Bush Telegraph. One unused red constant on the category page will be removed.

## Files

- `src/components/OpenNowSwitch.tsx` (new, shared switch)
- `src/pages/Categories.tsx` (chips, switch, Emergency Services grid and count)
- `src/pages/CategoryPage.tsx` (use the shared switch, drop the unused red constant)
- `src/lib/listingInfoCard.ts` and `src/lib/listingInfoCard.test.ts` (sentence case, new "closes soon" tone)
- `src/components/listing/ListingInfoCard.tsx` (capital-letter exemption, amber title)
- `src/lib/listingCardHours.ts` and `src/lib/listingCardHours.test.ts` (minutes until closing, shared colour rule and its tests)
- `src/components/listing/ListingCardMeta.tsx` (card footer colour)
- `src/components/profile/SavedCard.tsx` (saved card colour)
- `src/pages/ListingDetail.tsx` (Opening Hours line colour)
- `AGENTS.md` (one line naming where the closing colour rule lives)
- `roadmap.md` (new Done entry, existing entries kept)
- Saved project notes: Explore page, and the open/closed bar

## Technical details

- `listingCardHours` returns `minutesLeft` for open states (overnight runs included); a `closingTone(minutesLeft)` helper in the same file returns grey or amber and imports the single `SOON_MINUTES = 60`.
- `hoursRow` returns a new tone `"soon"` when open with 60 minutes or less left; `ListingInfoCard` maps it to #9A5B00 and keeps the green clock tile.
- `ListingCardMeta` and `SavedCard` replace `startsWith("Closes ") ? CLAY` with the helper; `ListingDetail.hoursStatusLine` uses the same helper with its own `minutesLeft`.
- Explore grid: `gridCategories` excludes featured titles only when the search box is empty.
- Open Now on Explore keeps living in the existing quick-filter state, so the query and heading logic are untouched.
- Checks: unit tests for the colour rule at 61, 60 and 0 minutes and for the new strings; browser checks on Explore, a category page, a listing page and Saved at phone and desktop widths.
