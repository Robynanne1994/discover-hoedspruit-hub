# Explore: Emergency Services and Tourists Corner cards

Nothing will be built or published until you approve this plan.

## Current state

- Explore is `src/pages/Categories.tsx` at `/categories`.
- Emergency Services is a full-width white card with 16px radius, `14px 16px` padding, a 48px red icon circle, a white 24px siren, a 17px Helvetica Neue weight 700 title and an 18px `ArrowUpRight` icon. It opens its existing `/category/:id` destination.
- ATMs and Fuel Stations sit directly below it in a two-column row. Those cards and their links remain unchanged.
- The vertical gap in this card group is currently 12px, rather than 10px.
- `/tourists-corner` is already a live public route, so no new page or route is needed.

## 1. Strengthen the Emergency Services card

Keep its current size, padding, layout, title wording, link and behaviour. Change only its colours and shadow:

- Card background: solid `#C0392B`, retaining the 16px radius.
- Title: white `#FFFFFF`, retaining Helvetica Neue 17px and weight 700.
- Icon circle: white `#FFFFFF`, retaining its 48px size.
- Siren: `#C0392B`, retaining its 24px size and 1.8 stroke.
- Right-hand `ArrowUpRight`: white, retaining its 18px size and 1.5 stroke.
- Shadow: `0 6px 16px rgba(192,57,43,0.25)`.
- No border, as today.

The white title and icon against `#C0392B` have a calculated contrast ratio of 5.44:1, which passes the requested 4.5:1 minimum. I will verify the rendered colours in the browser as well.

## 2. Add the Tourists Corner card

Add one full-width link directly below the ATMs and Fuel Stations row, using the same row layout and dimensions as Emergency Services:

- Destination: `/tourists-corner`.
- Accessible name: `Visiting Hoedspruit? Browse the Tourists Corner guides`.
- Background: `#F5F0E8`.
- Border: `1.5px solid #423324`.
- Radius: 16px.
- Padding: `14px 16px`, with the same 16px gap between the icon circle, text and arrow as Emergency Services.
- Left icon circle: 48px, `#423324`, with a white Lucide `Luggage` icon at 24px and stroke 1.8.
- Title: `Visiting Hoedspruit?`, in ink `#1A1A1A`, using the same Helvetica Neue 17px weight 700 styling as Emergency Services.
- Subtitle: `Browse the Tourists Corner guides`, on one line beneath the title, in muted grey `#5F5E52` at 12px.
- Right-hand arrow: the same 18px `ArrowUpRight` with 1.5 stroke, in ink `#1A1A1A`.
- The whole card remains one link and tap target.

Set the vertical gap throughout this top card group to 10px, as requested. This changes the existing Emergency Services to ATMs/Fuel gap from 12px to 10px as well, so all three levels have consistent spacing. The cards themselves do not change size.

## Keep as is

- ATMs and Fuel Stations cards, counts and destinations.
- Explore search, search results, Quick Filters, Open Now, All Categories, grid/list views and everything below them.
- Emergency Services remaining searchable and excluded from the unsearched All Categories grid.
- The Home Emergencies tile.
- The existing Tourists Corner entries on Home and Profile.
- All Tourists Corner pages and their content.
- No database, data or route changes.

## Files to touch

- `src/pages/Categories.tsx`: import `Luggage`, restyle Emergency Services, add the Tourists Corner card and set the group's 10px vertical gaps.
- `roadmap.md`: add a Done entry after completion; no existing entries will be removed.
- Saved project note `features/explore-page.md`: record the red Emergency Services card, the Tourists Corner card and the 10px group spacing.
- Saved project note `features/tourists-corner.md`: record Explore as another entry point while retaining Home and Profile.
- `.lovable/plan.md`: this plan.

No changes are needed in `src/App.tsx`, because `/tourists-corner` is already registered. No new component, test file, colour token or architecture rule is needed for these two local card changes.

## Checks

- Open Explore at 1280px, 393px and 320px widths.
- Confirm Emergency Services keeps its current dimensions and opens the same category, with the requested red background, white text, white circle, red siren, white arrow and soft red shadow.
- Confirm the Tourists Corner card sits full width directly below ATMs and Fuel Stations, with the requested border, icon, title, subtitle, arrow and 10px vertical spacing.
- Confirm its accessible name is exactly `Visiting Hoedspruit? Browse the Tourists Corner guides` and that keyboard focus reaches the link.
- Open the card as a guest and confirm it reaches `/tourists-corner` without signing in.
- Confirm ATMs and Fuel Stations still open their existing pages and that their appearance is unchanged.
- Confirm search, Quick Filters, Open Now, All Categories and the grid/list controls still behave as before, with no sideways overflow or browser errors.
- Recheck the computed white-on-red contrast and confirm the build passes.
