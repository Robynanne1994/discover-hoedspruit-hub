# Change 13: Event date badges on photos, day first and top left

Change 12 (Explore grid cards with the name on the photo) is already built and saved, so this plan covers change 13 on its own. Nothing is built until you approve, and nothing is published.

## What I found

There are two date badges that sit on an event or occasion photo in the app today.

| Where | Card | Today | After |
|---|---|---|---|
| Home, "Upcoming Events" | Tall photo card | White pill, top left, 8px from the top and left edges. Day then month: "18 DEC". Multi-day: "18–20 DEC" (joined by a dash with no spaces), or "30 DEC – 2 JAN" across months | Same pill, same corner, same 8px inset. One-day text unchanged. Multi-day reads "18 - 20 DEC" and "30 DEC - 2 JAN" (plain hyphen with spaces, as in your example) |
| Events page, "Featured Events" | Poster card (shared with Happening Soon) | White round badge, top right, 10px from the top and right edges. Month on top, day number underneath: "DEC" over "18" | Same round badge, top left, 8px from the top and left edges. Day number on top, month underneath: "18" over "DEC" |
| Events page, "Happening Soon" | Same poster card | Same as Featured Events | Same as Featured Events |
| Events page, occasions shown in either row | Same poster card | Same round badge, top right | Same round badge, top left, day on top |
| Admin picture crop tool, event "poster" slot | Guide drawn over the picture | Round badge drawn top right, month over day, legend "The date roundel sits in the top-right corner." | Drawn top left, day over month, legend "The date roundel sits in the top-left corner." It reads the same measurements as the live card, so the two cannot disagree |

Places checked that have no date badge on a photo, so nothing changes there:

- Events page list rows ("18 Dec (Fri)" with the calendar icon): date is text in a row.
- Event detail and Occasion detail pages: date is text in rows.
- Saved (events and occasions): date is text under the photo; the photo carries only the type label, heart and an "Ended" chip.
- Search results: round thumbnails with no badge.
- Local channel pages: no event date badge.
- Listing page Events and Occasions tabs: use the Events page list row, text only.
- Notifications and the business portal: no date badge on photos.

## One thing already in the top left

On the Events page poster card, occasions carry a small brown "OCCASION" label in the top left of the photo (10px in). Moving the round date badge there would put the two on top of each other.

Suggested fix, included in this plan: move the "OCCASION" label to the top right of the photo, at the same 8px inset, with its shape, size, colours and font unchanged. The two simply swap corners, so the date is always top left on every card.

Approving this plan approves that swap. If you would rather the label went somewhere else (for example bottom left of the photo, or under the date badge), say so and I will change the plan before building.

Nothing else sits in the top left of either card: no Featured mark, Verified mark or save heart on these photos. The Home card has nothing else in its top corners.

## What stays exactly as it is

- Each badge's shape, size, colours and font (Home white pill; Events 46px white round badge with the Nohemi day number and small grey month).
- The round badge keeps showing the event's start day only, as today. It has never shown a range, and a range does not fit a 46px circle, so the day-first range rule applies to the Home pill, which is the only badge that shows ranges.
- Events list rows, detail pages, Saved, Occasion detail and every other text date.
- Card sizes, photos, titles, and the order of the rows.

## Files I will touch

- `src/pages/Events.tsx`: poster card badge moves to the top left with the day above the month; the "OCCASION" label moves to the top right.
- `src/lib/cardChrome.ts`: the round badge's shared position becomes 8px from the top and left.
- `src/lib/imageSlotGuides.ts`: crop guide for the poster slot anchors top left, with the new legend.
- `src/components/admin/CropGuides.tsx`: the drawn guide badge shows the day above the month.
- `src/lib/eventDates.ts`: the short date used by the Home pill joins ranges with " - " (this function is used by the Home pill only).
- `src/components/home/HomeWhatsOn.tsx`: no visual change expected; touched only if the pill needs its width limit adjusted for the slightly longer range text.
- `src/lib/eventDates.test.ts` and `src/lib/imageSlots.test.ts`: add or update small tests for the day-first range text and the top-left guide position.
- `roadmap.md`: a new Done entry (existing entries kept).
- Project notes for the Events page and Homepage design, and one architecture rule line so the badge order and corner stay consistent.

## Checks before I report back

- Home at phone and desktop widths: pill top left at 8px, one-day and multi-day wording, long cross-month range still fits inside the card.
- Events page Featured Events and Happening Soon: round badge top left at 8px, day above month, same size and colours as before.
- An occasion poster card: date top left, "OCCASION" top right, no overlap, at 320px too.
- Events list rows, Saved and detail pages unchanged.
- Admin crop tool poster guide matches the live card.
- Tests and the build pass.
