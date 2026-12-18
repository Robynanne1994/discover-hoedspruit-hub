# Home Shortcut Grid

## Scope
Replace the Home shortcut strip with eight small tiles in a four-column, two-row grid. Keep the Home header and everything from Active Specials onwards unchanged. Do not publish or change any stored data.

The current Home component contains nine horizontally scrolling shortcuts. This change replaces that set with the requested eight, removing Party, Pamper, Medical and All from this shortcut area only.

## Layout and Styling
- Four equal columns, two rows, 8px gaps and 20px side insets. Remove horizontal scrolling and viewport-based tile widths.
- White tiles, 16px corners, approximately 82px tall, centred contents. Allow height to grow only if enlarged text needs it, without clipping labels.
- Each tile has a 36px circular icon surface above its label with approximately 7px between them.
- Ordinary circles use #F5F0E8 with #423324 icons. Emergencies uses #C0392B with a white Siren, matching Explore's existing emergency colour.
- Lucide icons at approximately 19px with stroke 1.7. Use Siren, UtensilsCrossed, BedDouble, Mountain, ShoppingBag, Banknote, Fuel and Luggage.
- Labels use Helvetica Neue, 11px, weight 600, #1A1A1A, centred. Allow two lines, including Tourists Corner. Do not truncate names.
- Each entire tile is one link with an accessible name exactly equal to its label. Icons are hidden from screen readers. Keep keyboard focus visible and the existing press feedback.

## Order and Confirmed Destinations
The five category IDs below were checked against the current category records. All eight destinations already have registered routes. Fuel Stations has an existing public page and Explore already links to it, so no placeholder or new page is required. Its published deployment has not been separately checked during planning.

| Position | Label | Existing destination |
| --- | --- | --- |
| 1 | Emergencies | `/category/8d2d6a71-d5ee-4119-9fb4-dd24ff66a6d6`, Emergency Services, the same category as Explore |
| 2 | Eat | `/category/c867119f-8ca9-45a7-870e-6671f028748c`, Restaurants & Cafés |
| 3 | Stay | `/category/cef1c5ad-b199-41c9-bc8a-5834703a953a`, Accommodation |
| 4 | Do | `/category/4dc26115-569e-4af7-868a-9f783f8a38eb`, Activities & Adventures |
| 5 | Shop | `/category/7b335bd5-3ce9-4ecd-92bd-3735804402b8`, Shopping |
| 6 | ATMs | `/atms` |
| 7 | Fuel | `/fuel-stations`, public Fuel Stations |
| 8 | Tourists Corner | `/tourists-corner`, main guide page |

## Spacing and Unchanged Areas
- Preserve the existing 24px spacer between HomeMasthead and the shortcuts.
- Preserve the existing 44px gap between the shortcut area and Active Specials.
- The grid itself will be taller than the strip, so subsequent sections naturally move down. Their spacing, contents and behaviour do not change.
- Leave Explore's Emergency Services, ATMs and Fuel Stations cards untouched.
- Leave the Tourists Corner entry in Profile untouched.
- Keep the existing Home page background, bottom navigation and clearance.

## Technical Details and Files to Touch
1. `src/components/home/HomeCategoryChips.tsx`: replace the scrolling layout and shortcut array, update icon imports, tile styles and accessible names. Reuse the existing component rather than creating a second shortcut implementation.
2. `roadmap.md`: append a completed entry after implementation and checks. Preserve every existing entry.
3. `/mnt/project/memory/features/homepage-design.md`: record the eight-tile Home layout and spacing requirement after approval.
4. `/mnt/project/memory/features/tourists-corner.md`: record the additional Home entry while retaining Profile access after approval.
5. `.lovable/plan.md`: this plan, subject to normal approval archiving.

No changes are needed to `src/pages/Index.tsx`, `src/App.tsx`, Explore, destination pages, shared typography or AGENTS.md. Existing Home wrappers already provide the required surrounding gaps.

## Checks After Approval
- Check at 320px, 393px and 1280px widths: all eight tiles visible in four columns and two rows, no sideways scrolling, correct order, circles, labels and spacing.
- Check Tourists Corner and Emergencies fit without text clipping, including enlarged text. Each tap area remains at least 44px tall.
- Activate all eight links and confirm the expected page or category opens. Confirm Fuel Stations opens the public page without sign-in.
- Check accessible names, keyboard focus and decorative icons.
- Confirm the header, Active Specials and lower sections retain their styling and the existing 24px and 44px surrounding gaps.
- Confirm Explore cards and Profile's Tourists Corner entry remain unchanged.
- Read the fresh build result and fix any reported errors. Commit the approved change only after checks pass. Do not publish.
