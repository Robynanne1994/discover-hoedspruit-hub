# Ten small UI changes

Changes 1 to 4 are unchanged from the plan you approved at 11:02, and they are already built and saved (not published). Changes 5 to 10 are new and nothing in them is built until you approve. Nothing will be published.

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

## 5. Specials cards: two text colours

- Crossed-out old price: #9C9387 becomes muted grey #5F5E52. Strikethrough and size unchanged.
- Offer line ("Selected Gift Sets", "20% Off", "Up to 15% Off"): #B4522E becomes #A3472A.
- I will add a contrast test for both against the footer #F7F2E6.

Every place these appear (all drawn by one shared footer strip, so one change covers them):

| Place | Old price | Offer line |
|---|---|---|
| Specials page grid cards | changes | changes |
| Specials page featured deal card | changes | changes (the chip's pale wash is re-tinted from the new colour so text and chip still match) |
| Home "Active Specials" cards | changes | changes |
| Special detail page | already muted grey #5F5E52, no change | not shown |
| Saved specials on My Profile and other profiles | not shown | not shown (olive foot strip), no change |

Other uses of #9C9387 are muted text on FAQs and four Account pages, not special cards. Left alone.

## 6. Profile: remove the small label

Remove "YOUR LOWVELD LOCAL" above "Create Your Free Account" on the signed-out Profile card. Logo, heading, spacing below and everything else stay. The same words on the Welcome screen and the Home masthead are not touched.

## 7. Profile: "Promotions" becomes "Specials"

The app calls specials "Promotions" in exactly two places, both the Submissions list:

- Signed-out Profile page
- Signed-in Profile (account) page

Both are renamed to "Specials". Icon and link unchanged. No other "Promotions" wording exists in the app.

## 8. Listing info card: "Read" becomes "Reviews"

The rating row's link text changes to "Reviews". Same chevron, same link.

## 9. Explore: no zero counts while loading

Until both the categories and the listing counts have arrived, the line under All Categories shows a skeleton bar (about 170px wide, the height of the text line) instead of "0 Categories · 0 Listings". The real line replaces it with no layout jump.

## 10. Image and card loading skeletons

- Skeleton colour: warm sand #E4DBC6, a little darker than the #F4EFE3 placeholder, with a gentle pulse. This is a new colour, so approving the plan approves it.
- Reduce Motion: the pulse stops and the block stays a flat #E4DBC6. This is set on the shared skeleton, so it also applies to the skeletons already on Events, Specials and the listing page.
- Image areas: Explore category cards (grid and list) and category page listing cards show the skeleton until the picture has loaded, then the picture appears. A card with no picture keeps today's plain placeholder.
- Before data arrives:
  - Explore: six skeleton cards shaped like the real ones (white card, image block, a title bar and a shorter count bar) in grid view, and matching rows in list view, replacing today's plain grey blocks.
  - Category pages: skeleton listing cards (4:3 image block, title bar, location bar, footer strip) replace the spinner and the word "Loading".
- The existing shared skeleton is reused for every piece.

Optional idea, not included: the skeletons on Events, Specials, the listing page and Explore quick filter results use a faint grey tint today. I can move them to the same warm colour if you want them all identical.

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

New items 5 to 10:

- `src/lib/specialCard.ts` and `src/lib/specialCard.test.ts` (offer colour, contrast test; test file created if missing)
- `src/components/specials/SpecialValueBar.tsx` (old price colour)
- `src/pages/Specials.tsx` (featured chip wash re-tinted)
- `src/pages/MyProfileGuest.tsx` (remove label, rename Promotions)
- `src/pages/MyAccount.tsx` (rename Promotions)
- `src/lib/listingInfoCard.ts` and `src/lib/listingInfoCard.test.ts` ("Reviews")
- `src/components/ui/skeleton.tsx` (warm colour, Reduce Motion)
- `src/components/SkeletonImage.tsx` (new, picture with a skeleton until loaded)
- `src/pages/Categories.tsx` (count skeleton, skeleton cards, image skeletons)
- `src/pages/CategoryPage.tsx` (skeleton cards, image skeletons)
- `AGENTS.md` (one line naming the shared image skeleton)
- `roadmap.md` (new Done entry, existing entries kept)
- Saved project notes: Specials, Explore page, and a new note for the skeleton colour

## Technical details

- `listingCardHours` returns `minutesLeft` for open states (overnight runs included); a `closingTone(minutesLeft)` helper in the same file returns grey or amber and imports the single `SOON_MINUTES = 60`.
- `hoursRow` returns a new tone `"soon"` when open with 60 minutes or less left; `ListingInfoCard` maps it to #9A5B00 and keeps the green clock tile.
- `ListingCardMeta` and `SavedCard` replace `startsWith("Closes ") ? CLAY` with the helper; `ListingDetail.hoursStatusLine` uses the same helper with its own `minutesLeft`.
- Explore grid: `gridCategories` excludes featured titles only when the search box is empty.
- Open Now on Explore keeps living in the existing quick-filter state, so the query and heading logic are untouched.
- Checks: unit tests for the colour rule at 61, 60 and 0 minutes and for the new strings; browser checks on Explore, a category page, a listing page and Saved at phone and desktop widths.

New items:

- `SPECIAL_OFFER_INK` becomes `#A3472A`; `SpecialValueBar`'s `strike` uses `MUTED`; `OFFER_CHIP_BG` becomes `rgba(163, 71, 42, 0.09)`.
- `Skeleton` default becomes `bg-[#E4DBC6] animate-pulse motion-reduce:animate-none`; existing callers that pass their own inline tint keep it.
- `SkeletonImage` tracks `onLoad`/`onError` (and an already-complete cached image) and fades the picture in over the skeleton; no fade under Reduce Motion.
- Explore count line: skeleton while `isLoading` or `listingCountData === undefined`.
- Checks: unit tests for the colours and "Reviews"; browser checks with slowed responses on Explore and a category page at phone and desktop widths, plus one run with Reduce Motion emulated to confirm the animation is off.


## 11. Bottom navigation: a label under every tab

Update the shared BottomNav used on phone and web. The five destinations, route matching and places where the bar is hidden stay unchanged.

- Five equal-width tabs, each a vertical column with its icon above its label: Home, Explore, Specials, Events and Profile.
- Keep the existing Lucide icons, set to about 21px with stroke 1.8.
- Every label uses Helvetica Neue 11px:
  - Inactive: weight 500, muted grey #5F5E52.
  - Active: weight 700, brown #423324.
- The active tab gets a brown #423324 pill about 56px wide and 30px tall behind the icon only, with a white icon. Its label sits below the pill, not inside it. The current wide pill containing icon and label goes away.
- Inactive icons are brown #423324 with no pill.
- About 4px separates the icon pill, or inactive icon, from its label.
- Each link fills its whole column and is 58px tall, so every tap area is comfortably above the 44px minimum.
- Keep the cream bar, 32px rounded top corners, border, shadow and safe-area bottom padding exactly as they are. The 58px content row can fit the 30px pill, 4px gap and 11px label, so its height and `--nav-clearance` stay unchanged. Browser checks will confirm that the last content on pages with fixed action bars remains clear of the navigation.
- Add `aria-current="page"` to the active link and remove it from inactive links. Keep each link's existing accessible label, which matches its visible label.
- The current pill does not slide; it only transitions its background and padding. Replace that with a simple 200ms background-colour transition on the small active pill, with no sliding animation. Reduce Motion turns the transition off.

### Files for change 11

- `src/components/BottomNav.tsx` (equal columns, icon and label layout, active pill, colours, tap areas, accessibility and motion)
- `roadmap.md` (new Done entry, existing entries kept)
- Saved project note: Standard Nav (labels under every tab and the small active pill)

No change is needed in `src/App.tsx`, because it already renders this shared navigation on phone and web. No change is planned in `src/index.css`, because the navigation row and `--nav-clearance` stay at their current heights.

### Checks for change 11

- Browser checks at phone widths and 1280px desktop width: all five labels are visible, columns are equal, the active pill is 56 by 30px, inactive tabs have no pill, and every link is at least 44px tall.
- Activate each tab and confirm its route, visible active styling and `aria-current="page"`; confirm only one tab is current at a time.
- Confirm Profile still points to the correct signed-out or signed-in destination.
- Emulate Reduce Motion and confirm the pill transition is off.
- Check representative scrolling pages and detail pages with fixed action bars to confirm nothing is hidden behind the unchanged bar.
- Confirm the bar remains hidden on admin, welcome, password reset and complete-profile screens.
