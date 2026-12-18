# Listing page: the action buttons replace the bottom nav

## What you will see

On a listing page the bottom nav is gone, and the action buttons sit in a solid white bar fixed to the bottom of the screen in the nav's place. Nothing floats over the page any more, and the page scrolls fully clear of the bar.

```text
Today                              After
+---------------------------+      +---------------------------+
| page content              |      | page content              |
| [WhatsApp][Call][Dir][Web]|  ->  | (scrolls fully clear)     |
|  floating over content    |      +---------------------------+
+---------------------------+      | [WhatsApp][Call][Dir][Web]|
| Home Explore ... Profile  |      |  solid white bar + inset  |
+---------------------------+      +---------------------------+
```

## The bar

- White #FFFFFF, hairline top border rgba(26,26,26,0.08), a soft upward shadow (0 -4px 16px rgba(26,20,14,0.06)), square top corners.
- Fixed to the bottom, full width of the app column (on web the app is a centred 480px column, so the bar matches that column exactly as the nav does today).
- Padding 10px 14px, plus the safe-area bottom inset so the buttons clear the home indicator.
- Marked up as a navigation region named "Listing actions", so screen readers can jump to it. Buttons stay ordinary links in page order, reachable by keyboard, with a visible focus ring.

## The buttons

- Same buttons, icons, labels and order as today, and the first one stays the filled brown #423324 button with white icon and text.
- The others are white with a 1px hairline border rgba(26,26,26,0.10).
- Equal widths, 8px gap, 16px radius (18px today), at least 58px tall, icon above label.
- The floating drop shadows under each button go, since the buttons now sit inside a solid bar. Press feedback (slight shrink) stays.
- Each button keeps its accessible name (its label).

## Which buttons show (unchanged)

The rules stay exactly as today, including the two-button top-up:
- WhatsApp, Call, Directions, Website (labelled Facebook or Instagram when the website field holds one of those).
- A listing with a real website but no WhatsApp also gets its Facebook or Instagram page.
- A bar with only two buttons takes the next available of Email, Facebook, Instagram to reach three.
- Fewer buttons share the width equally. A listing with no buttons gets no bar at all.

Note: the first button is the brown one whichever it is. A listing with no WhatsApp has a brown Call button today, and that stays.

## Bottom nav on listing pages

- Hidden on every /listing/... page, phone app and web.
- Finding: the listing page currently draws the bottom nav twice (the app-wide one and a second copy inside the page, stacked exactly on top of each other). Both are removed for listing pages.
- This covers the listing's loading, error and "Listing not found" screens too. Each of those already has the back arrow, and "Listing not found" has its Back to Home and Explore buttons, so nobody is stranded.
- Getting back is unchanged: the back arrow at the top and the phone's back button or swipe.

## Page padding

- The page measures the bar's real height as drawn (which already includes the safe-area inset) and uses that plus a 20px gap as its bottom padding. It re-measures if the bar changes size (larger text, rotation).
- With no bar, the page keeps a 20px gap plus the safe-area inset.
- Toast messages and the pop-up sheets (More Options, Suggest an Edit, the photo viewer) open above the bar as they do above the nav today.

## Other detail pages (not changed in this plan)

| Page | Has the same floating bar above the nav? | What it shows |
|---|---|---|
| Event | Yes | Booking button (brown, labelled by booking type), Facebook / Instagram / Website, Directions, Calendar. Hidden on past events. |
| Occasion | Yes | Booking button (or "Bookings closed", greyed), Facebook / Instagram / Website, Directions, Calendar. |
| Special | Yes | Booking, WhatsApp, Call, Business (opens the listing), plus Email when there is room for a fourth. |
| Local channel | Yes | One wide brown button with the channel's own label (for example open the link or view the QR code). Always shown. |
| ATMs | No | No floating bar. Each ATM is a card on the page. |
| Fuel Stations | No | No floating bar. Directions, Call and Suggest an Edit sit inside the station pop-up sheet. |

Event, Occasion and Special pages also draw the bottom nav twice in the same way as the listing page. That is harmless to look at and is left alone here.

## Files I will touch

- `src/pages/ListingDetail.tsx`: new solid bar and button styling, floating version removed, the page's own nav copies removed (four places), measured bottom padding.
- `src/App.tsx`: hide the app-wide nav on listing pages.
- `src/lib/navVisibility.ts` (new) and `src/lib/navVisibility.test.ts` (new): the one rule for where the nav is hidden, with a test (hidden on listing pages and on the screens that hide it today, shown everywhere else).
- `roadmap.md`: a new Done line, existing entries kept.
- Notes: Listing Detail View and Standard Nav, and their index lines.
- `AGENTS.md`: one short rule naming where the nav-hiding rule lives.

Not touched: `BottomNav.tsx`, `index.css`, `actionBarFill`, the Event, Occasion, Special and Local Channel pages, any data.

## Technical details

- `navHidden(pathname)` in `navVisibility.ts` returns true for `/admin...`, `/welcome`, `/reset-password`, `/complete-profile` and `/listing/...`; `ConditionalBottomNav` calls it.
- Bar: `position: fixed; bottom: 0; left: 50%; translateX(-50%); width: 100%; max-width: 480px; z-index: 50; padding: 10px 14px calc(10px + var(--safe-bottom))`.
- Height via a `ResizeObserver` on the bar (`offsetHeight`), stored in state and applied as the page's `paddingBottom`; first paint uses `calc(78px + var(--safe-bottom) + 20px)` so there is no jump.
- No database, function or schema change.

## Checks

- Unit test for the nav rule, and the existing action bar tests.
- In the browser at 393px, 320px and desktop: no bottom nav on a listing; bar white, at the very bottom, buttons equal width, 8px gaps, 16px radius, at least 58px tall; first button brown; listings with four, three and two-topped-up buttons; a listing with no buttons has no bar; scrolled to the end on each tab (About, Hours, Contact, Location) the last item sits fully above the bar; nav still shows on Home, Explore, a category page, an event and a special; loading and not-found screens have no nav; keyboard Tab reaches every button; no sideways overflow or page errors.
- Nothing published.
