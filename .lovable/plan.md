# Explore grid cards with the name on the photo

This plan covers change 12 only because change 11 is already approved and built. Nothing will be built or published until this plan is approved.

## 1. Replace the grid card's white strip with a photo overlay

Update only the All Categories grid cards on Explore:

- Make the whole card a square 1:1 photo tile with 16px rounded corners and clipped overflow.
- Keep the existing two-column grid, 12px gap, 20px page inset, category order, listing counts and card press behaviour.
- Keep the whole card as one link to the same category page.
- Fill the card with the existing category image through the existing `SkeletonImage`, retaining centred `object-fit: cover` cropping and the current image-loading behaviour.
- For a category without a photo, keep the current #E6E0D2 placeholder behind the same overlay and text.

Add the same bottom fade to every grid card:

```text
linear-gradient(to top, rgba(26,20,14,0.82) 0%, rgba(26,20,14,0.45) 38%, rgba(26,20,14,0) 65%)
```

Place the text in a bottom-anchored container, 14px from the left, 12px from the right and 12px from the bottom:

- Category name: Nohemi 18px, weight 550, letter spacing -0.3px, line height 1.15, white. Reuse `type.overlayTitle` with the requested line-height and colour overrides.
- Clamp the name to two lines with an ellipsis. Because the text container is anchored to the bottom, a second line grows upwards and the card remains square and the same size as every other card.
- Count: 4px below the name, Helvetica Neue 12px, white at 88% opacity. Keep the existing "1 Listing" / "N Listings" wording and singular/plural rule.

Give each grid link the explicit accessible name "<Category name>, <count> Listing" or "<Category name>, <count> Listings" as appropriate, without duplicated text from the image alternative.

## 2. Check and, if needed, strengthen the fade

- Check the name and the 88%-white count against the actual rendered backdrop behind their text on the brightest current category photos, including a two-line name whose top line reaches higher into the fade.
- Require at least 4.5:1 contrast for every text line.
- If any line fails, slightly deepen or extend the fade uniformly on every grid card, then repeat the contrast check. Do not add different per-card colours or text shadows.

## 3. Update only the grid loading placeholders

- In grid view, replace each current skeleton card and its separate white text strip with one square skeleton block per card, with a 16px radius, in the same six-card loading grid.
- Keep the shared warm skeleton colour, gentle pulse and Reduce Motion behaviour already supplied by `Skeleton`.
- Keep `SkeletonImage` on the real photos so each photo still has its own loading skeleton.
- Leave the list-view loading rows exactly as they are.

## 4. Remember the Grid/List choice on this device

Grid remains the default when there is no saved choice. Add a small localStorage preference for Explore's existing view mode:

- Read it lazily when the page initialises, accepting only "grid" or "list".
- Save the new choice whenever the visitor uses the existing Grid/List buttons.
- Wrap both reading and writing in try/catch. Missing, invalid or unavailable storage falls back to grid without blocking the page.
- Keep the existing buttons, selected styling, `aria-pressed` states and immediate switching behaviour unchanged.

## 5. Keep the matching admin image preview accurate

The admin category image screen deliberately mirrors the public grid and list cards. Update its Grid view preview to use the same square photo, fade and bottom-left text treatment so the crop preview still resembles Explore. Its List view preview and the shared 1:1 image-box measurements stay unchanged.

## Explicitly unchanged

- Explore list view: the 96px photo, name, count and arrow remain exactly as they are.
- The top Emergency Services card, ATMs and Fuel Stations cards, Quick Filters, Open Now switch, sort chips, search, category filtering and the "X Categories · X Listings" line.
- All category data, image crops, routes and listing-count calculations.
- The shared `SkeletonImage`, `Skeleton`, typography tokens and category image-slot definitions; the existing pieces already provide the required loading, font and square-crop behaviour.
- No other page and no backend changes.

## Files to touch

- `src/pages/Categories.tsx` — grid photo card, fade, overlaid name and count, accessible link name, square grid skeletons and remembered view choice.
- `src/components/admin/CategoryImagePreview.tsx` — Grid view preview only; List view preview unchanged.
- `roadmap.md` — add one Done entry after implementation; never remove existing entries.
- Saved project note `features/explore-page.md` — record the photo-overlay grid card and device-remembered view choice.

No new component, utility module, test file, colour token or database migration is needed.

## Checks

- Browser checks at 320px and 393px phone widths and at 1280x1800 desktop size: two equal square columns, 12px gaps, 20px inset, 16px corners, no white strip and no sideways overflow.
- Confirm the requested fonts, sizes, weights, text positions, 4px name-to-count gap and two-line upward growth with ellipsis. Check long names and enlarged text without changing the card's square size.
- Check the brightest current photos, a missing-photo category and the final contrast ratios; adjust the shared fade only if the 4.5:1 check requires it.
- Activate grid cards and confirm the same category destinations and exact accessible names. Confirm list view is visually and behaviourally unchanged.
- Switch to List, reload and confirm List is restored; switch back to Grid and confirm Grid is restored. Check invalid or blocked localStorage falls back safely to Grid.
- Delay category responses and image loads to confirm six square grid skeletons, unchanged list skeletons and per-image skeletons. Emulate Reduce Motion and confirm the pulse remains off.
- Open the admin category image preview and confirm its Grid view matches the new treatment while List view remains unchanged.
- Read the post-change build result and run the existing relevant tests. Do not publish.
