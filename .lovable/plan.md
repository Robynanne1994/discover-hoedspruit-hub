# Three small navigation, status and heading fixes

## 1. Bottom bar highlight

- Add `/tourists-corner` to the existing Home group in `BottomNav.tsx` using the current prefix matcher.
- Both `/tourists-corner` and every `/tourists-corner/...` sub-page will highlight Home.
- Leave every other route mapping, all navigation styling, labels, icons, tap targets and visibility rules unchanged.

## 2. Event and occasion status lines

### Event page

- Add a tested Johannesburg calendar-date check for whether an event has an occurrence today.
- Cover single-day events, every date from the start through the end of a multi-day run, individual performances and existing recurrence patterns.
- On `EventDetail.tsx`, use this order for the existing status line:
  1. Keep `Happening Now` while the event is live at the current Johannesburg time.
  2. Keep `Event has Passed` after the event has passed.
  3. Otherwise show `Today` instead of `Upcoming` when the event is on today in Africa/Johannesburg, including later today and between performances.
  4. Keep `Upcoming` for future events and undated events.
- Keep the green dot, colours, typography, spacing and date after the status unchanged.
- Do not alter event visibility, admin tabs, saved events, cards or any other status display.

### Occasion page

- `OccasionDetail.tsx` already uses the same status line and already recognises today inclusively from the start date through the end date in Africa/Johannesburg.
- Change its today label from `Happening Today` to `Today` through the existing shared label helper.
- Keep `Upcoming`, `Occasion has Passed`, the green dot, styling, date and all booking and visibility rules unchanged. No direct page edit is needed.

## 3. Explore heading size

- In `Categories.tsx`, change only the `All Categories` heading from `type.pageTitle` to `type.sectionTitle`.
- This changes it from 28px to the standard Nohemi 24px, weight 550 heading.
- Keep its margins and container spacing, the `23 Categories · 799 Listings` count line, and the Grid/List switch layout and alignment unchanged.

## Files I will touch

- `src/components/BottomNav.tsx`
- New `src/components/BottomNav.test.tsx`
- `src/pages/EventDetail.tsx`
- `src/lib/eventLive.ts`
- `src/lib/eventLive.test.ts`
- `src/lib/occasionDetail.ts`
- `src/lib/occasionDetail.test.ts`
- `src/pages/Categories.tsx`
- `roadmap.md` (add a Done entry without removing any existing entries)
- Project notes for standard navigation, event details, occasions and Explore
- `.lovable/plan.md`

No changes to `src/App.tsx`, `src/pages/OccasionDetail.tsx`, `src/lib/type.ts`, routes, database data, backend functions or any other page.

## Checks before I report back

- Unit tests proving only Tourists Corner routes move to Home, with representative existing routes retaining their current tabs.
- Unit tests for Johannesburg midnight boundaries, later-today events, multi-day date inclusion, future events, performances and recurrence; confirm `Happening Now` and passed wording still take precedence.
- Update the occasion label test to expect `Today`, while its other statuses remain unchanged.
- Browser checks at 393px and 320px: Home highlighted on the Tourists Corner main page and a sub-page; the correct today, upcoming, live and passed status lines; the 24px Explore heading with its count and switch still neatly aligned; no horizontal overflow or unrelated visual changes.
- Run the relevant tests, full test suite and confirm a clean build. No SQL is needed and nothing will be published.
