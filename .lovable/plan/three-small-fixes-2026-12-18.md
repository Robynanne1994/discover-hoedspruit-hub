# Three Small Fixes

## 1. Filled Main Button On Event, Occasion And Special Pages

All these pages already use the same `DetailActionBar` component as listing pages. Its default behaviour fills the first available action brown #423324 with a white icon and label. Event and Occasion currently override that default by naming only Booking as primary, while Special names Booking, WhatsApp or Call. That is why a bar without those actions can be entirely white.

- Remove the `primaryKey` overrides from Event, Occasion and Special so all three inherit the listing page's existing first-action styling.
- Remove Special's now-unneeded derived `primaryKey` value.
- Do not change `DetailActionBar` itself: the existing component already supplies the shared colours, 16px radius, minimum 58px height, 20px icon, label styling, outline buttons and 0.98 press state.
- Keep every action array, order, label, icon, destination and click behaviour unchanged.
- A single available action will therefore be filled. Existing disabled actions, such as Bookings Closed, remain disabled and retain their current disabled treatment.
- Past events continue to hide the action bar as they do now. Local Channel and listing pages remain unchanged.

## 2. One 8px Gap Across Home Card Rails

The current values are confirmed as 4px in the shared listing rail used by Where To Eat, What To Do, Where To Shop and Where To Stay, 8px in Upcoming Events, and 12px in Active Specials.

- Add one exported `HOME_RAIL_GAP = 8` constant to `src/lib/appLayout.ts`.
- Use that constant in `HomeListings`, `HomeWhatsOn` and `HomeSpecials` instead of their separate numeric gaps.
- Leave card widths, heights, crops, scroll snapping, the 20px left inset and right padding unchanged. This keeps each row's next-card peek as close as possible to its current appearance while only the inter-card gap changes.
- Do not change the eight-tile shortcut grid, which already uses 8px, or any non-Home carousel.

## 3. Separate Around Hoedspruit Profile Card

Only two screens contain this Support group: `/my-profile-guest` and `/my-account`. No other copy was found.

On both screens:

- Move the internal Local Channels and Tourists Corner rows out of their Support items into a new Around Hoedspruit items list, in that order.
- Render `<SettingsSection label="Around Hoedspruit">` directly above Support. The shared section component already applies the uppercase eyebrow, `SECTION_INSET`-equivalent 24px inset, white 20px-radius card, 28px group spacing, existing icons, chevrons, row heights and dividers.
- Support keeps its remaining rows in their existing order. On both current screens that leaves Help Centre.
- Keep the separate external Local Channels submission row under Submissions on `/my-account`; it is not one of the two Support rows being moved.
- Keep both existing destinations unchanged: `/local-channels` and `/tourists-corner`.
- Do not change the shared `SettingsList` component or any other Profile, Account, Submissions, Community Love or Admin rows.

## Files To Change

Application code:
- `src/pages/EventDetail.tsx`
- `src/pages/OccasionDetail.tsx`
- `src/pages/SpecialDetail.tsx`
- `src/lib/appLayout.ts`
- `src/components/home/HomeListings.tsx`
- `src/components/home/HomeWhatsOn.tsx`
- `src/components/home/HomeSpecials.tsx`
- `src/pages/MyProfileGuest.tsx`
- `src/pages/MyAccount.tsx`

Project notes:
- `roadmap.md`
- `/mnt/project/memory/features/listings/detail-view.md`
- `/mnt/project/memory/features/event-detail-page.md`
- `/mnt/project/memory/features/occasions.md`
- `/mnt/project/memory/features/specials.md`
- `/mnt/project/memory/features/homepage-design.md`
- `/mnt/project/memory/features/account-settings-page.md`

No change is needed to `DetailActionBar.tsx`, `HomeCategoryChips.tsx`, `SettingsList.tsx`, `Index.tsx`, routes, database data or backend code.

## Checks

- Exercise Event, Occasion and Special bars with and without Booking, including a single-action bar where available. Confirm exactly the first available action matches the listing filled style, all others remain white outline, and labels, order and destinations are unchanged.
- Confirm disabled and past-event behaviour remains unchanged.
- Measure every named Home rail at 320px, 393px and desktop width: all gaps 8px, card dimensions unchanged, 20px left inset retained, and no horizontal page overflow.
- Check the guest Profile and signed-in Settings screens: Around Hoedspruit sits immediately above Support, contains Local Channels then Tourists Corner, both links work, and Help Centre remains in Support.
- Run the full test suite and confirm a clean build. No content or stored data will be changed, and nothing will be published.