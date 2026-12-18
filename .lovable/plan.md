# Explore Sort Label and Rating Pill Visibility

## Scope

Make the two requested presentation changes only. No sorting behaviour, routes, stored values, listing content, database settings or other page styles change.

## 1. Rename Explore's Default Sort Pill

In `src/pages/Categories.tsx`, change only the visible label for the existing `default` sort mode from "Default" to "Suggested".

- The button's accessible name comes from its visible text, so it becomes "Suggested" without adding a separate label.
- Keep `SortMode`, the stored value `"default"`, the initial selected state and the admin-defined category order unchanged.
- Keep "Most Listings" and "A – Z", all pill styling and the Grid/List switch unchanged.
- Leave the "Default" wording in the category page's Filter & Sort sheet and every other page untouched.

## 2. Make Rating Pills Visible on White Images

### Shared values

In `src/lib/cardChrome.ts`:

- Add a shared inset outline value equivalent to `1px solid rgba(26,26,26,0.14)`.
- Add that outline and the existing `CHIP_SHADOW` (`0 1px 4px rgba(0,5,5,0.14)`) to `CATEGORY_CARD_CHROME.rating`.
- Draw the outline inside the pill's existing box as an inset ring rather than adding a border. This preserves the current outer width and height, the existing `3px 8px` padding and the 8px top and left inset exactly.
- Keep the white background, text, star colour, fonts, gap, border radius and review count unchanged.

### Live category cards

In `src/pages/CategoryPage.tsx`, apply the shared outline and shadow to the existing top-left Google rating pill. Do not change when ratings appear or any card content, sizing or positioning.

### Admin crop guide

Keep the guide synchronised with the live pill:

- In `src/lib/imageSlotGuides.ts`, allow a pill guide to carry the shared inset outline, and pass the category rating's outline and shadow into its guide.
- In `src/components/admin/CropGuides.tsx`, draw those values together with the existing red guide line without changing the guide's dimensions or position.
- The category rating guide remains 17px tall at the same 8px top-left inset.

### Other listing surfaces

The code shows that Explore search results and Tourists Corner tiles do not render this Google rating pill, so they need no changes.

Saved listing tiles use their own smaller bottom-left rating chip. It already has `CHIP_SHADOW` but no outline, so:

- Add only the same inset outline to `SAVED_CARD_CHROME.rating` and the rating chip in `src/components/profile/SavedCard.tsx`.
- Pass that outline to the Saved rating guide as well.
- Keep its existing shadow, 18px height, padding, typography, bottom-left position and all type capsules and deal badges unchanged.

## Files To Touch

Application files:

- `src/pages/Categories.tsx`
- `src/lib/cardChrome.ts`
- `src/pages/CategoryPage.tsx`
- `src/lib/imageSlotGuides.ts`
- `src/components/admin/CropGuides.tsx`
- `src/components/profile/SavedCard.tsx`

Project notes:

- `roadmap.md`
- `/mnt/project/memory/features/explore-page.md`
- `/mnt/project/memory/features/category-detail/layout-and-navigation.md`
- `/mnt/project/memory/features/saved-page.md`

Planning file:

- `.lovable/plan.md`

No test-file changes are expected because the existing crop-guide test already asserts the rating guide's unchanged 17px height. No backend files, migrations, packages or generated files change.

## Technical Details

- Use an inset ring for the visible outline so it does not participate in layout. A conventional border could increase an auto-width pill's outer dimensions or require reducing its padding.
- Combine the inset ring and drop shadow in the pill's `boxShadow`, with the shared values imported from `cardChrome.ts` rather than duplicated in screens.
- Preserve the crop tool's existing inset red guide stroke as a separate editor aid.

## Checks

1. On Explore, confirm "Suggested" is the visible and accessible name, is selected initially, and still returns the categories to the admin-defined order after another sort is chosen.
2. Confirm the category page's Filter & Sort sheet still says "Default", and no other sort label changes.
3. On a category card with a white logo image and a Google rating, confirm the outline and shadow are clearly visible, the pill remains white, and its text and star are unchanged.
4. Measure the live pill before and after the treatment: identical outer dimensions and padding, with its top-left corner still exactly 8px from the image edges.
5. Open the admin crop guide with browser-only fixtures and confirm its rating guide matches the live pill's geometry, outline and shadow. Do not save a crop or alter a listing.
6. Check a Saved listing tile and confirm only its rating chip gains the outline, with its existing shadow and dimensions retained.
7. Check at 320px and 393px, plus the admin crop tool at desktop width, with no horizontal overflow or console errors.
8. Run the existing image-slot tests and the full test suite, then confirm the latest build entry is clean.
9. Add a Done entry to `roadmap.md` without removing existing entries. Do not publish.
