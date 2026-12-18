# Specials page wording

## What I confirmed

- The featured section heading is the literal text "Top Active Deals" in `src/pages/Specials.tsx`.
- With no filters and at least one featured special, the second heading is "Everything Else". Filtered views already use their category heading or "Specials", and the featured section is hidden while filters are applied.
- The second heading's count comes from `dealCountLabel` in `src/lib/specialValue.ts`. `SectionHead` already adds the brackets and supplies the muted styling and position. That helper is used only by this Specials page list heading, including its filtered states.

## Changes

1. Rename the featured heading to "Featured Specials".
2. Rename "Everything Else" to "More Specials". Keep the existing "All Deals" fallback when there is no featured section, and keep filter-specific headings as they are.
3. Change `dealCountLabel` to return only the number. The existing `SectionHead` brackets then render "(66)" instead of "(66 Deals)", with the same count, style and position in unfiltered and filtered lists.
4. Leave the heading structure as ordinary visible text, so its accessible wording updates with the visible wording. No new accessibility labels are needed.

No styles, spacing, carousel behaviour, grid, filters, sorting, section membership, Home wording or admin wording will change.

## Files I will touch

- `src/pages/Specials.tsx`: the two section-heading strings.
- `src/lib/specialValue.ts`: the shared count label and its nearby comment.
- `roadmap.md`: one new Done entry after implementation; no existing entries removed.
- Project memory note `features/specials.md`: record the approved wording rule.

No test file needs changing: the existing suite imports the count helper but has no assertions for its wording.

## Checks before I report back

- Check the Specials page with featured and non-featured sections, confirming "Featured Specials", "More Specials" and a number-only bracketed count.
- Apply a filter and confirm its existing heading and results remain unchanged while its count also drops the word "Deals".
- Check 320px, 393px and desktop widths for unchanged layout and no new overflow.
- Run the full test suite and confirm a clean build. No database changes and nothing published.
