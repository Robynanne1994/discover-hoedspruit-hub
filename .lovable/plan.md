# Listing editor refinements

## Wellness & Beauty treatments
- Add an “Existing treatment filters” selector above the current custom Treatment Filters input.
- Fill it with the same saved treatment values that supply the app’s treatment filter, alphabetically and without case-only duplicates.
- Selecting one adds it to the listing. The existing custom Add flow stays unchanged; once saved, a custom value joins the choices available on every other Wellness & Beauty listing.

## Accommodation dependencies
- Disable and visually grey out Free Breakfast unless Breakfast is Yes.
- Disable and visually grey out Airport Shuttle Free unless Airport Shuttle is Yes.
- Changing either parent from Yes to No or N/A resets its dependent setting to N/A, preventing a contradictory saved combination.

## Subcategories
- Show every stored subcategory for each selected category, including unused ones.
- Sort each category’s options A–Z and lay them out down three columns, continuing at the top of the next column rather than across rows.
- Keep existing selections, add-subcategory behaviour and sub-subcategory behaviour intact.

## Technical notes
- Reuse the existing treatment-filter parsing, shared tri-state control and current listings data; no database migration is needed.
- Add focused tests for treatment-choice reuse, dependent toggle reset/disable rules, complete A–Z subcategory ordering and column-major distribution.
- Run the targeted tests, check the build log and verify the editor in a signed-in browser without saving changes to real listings.
- Add the completed work to roadmap.md without removing any existing entries.
