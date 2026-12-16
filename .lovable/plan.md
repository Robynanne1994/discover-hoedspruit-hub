# Listing More Options Sheet

## Scope
Update only `src/pages/ListingDetail.tsx` and the shared business-access helper needed for the feature-switch check. Remove the Suggest an Edit card from the About, Contact and Details tabs, move that action into a new More options sheet, and leave every other listing-page behaviour unchanged. Do not change listing data, the database, the admin pencil, the claim flow or the existing SuggestEditSheet contents. Do not publish the app.

## Changes
1. **Remove the old tab cards**
   - Delete the three remaining `SuggestEditCard` renders from About, Contact and Details.
   - Remove the now-unused `SuggestEditCard` definition and any imports it alone used.
   - Leave the Location tab without the card, as it is now, and make no changes to Hours, Menus, Gallery or the related-content tabs.

2. **Add the header action**
   - Add a third 40px round button beside Share and Save in both the hero header and the no-hero header, using the existing `floatBtn` style and an 8px gap.
   - Use Lucide's horizontal three-dots `MoreHorizontal` icon and the exact accessible name **More options**.
   - Keep the existing Share, Save and admin Edit buttons and their behaviour unchanged.

3. **Add an extensible bottom sheet**
   - Build a small `ListingMoreOptionsSheet` with a data-driven option list, so later options only need another item rather than another sheet.
   - Match the existing sheet treatment: dimmed backdrop, cream surface, rounded top corners, slide-up motion and safe bottom padding. Give it an accessible dialog name, allow backdrop dismissal and prevent option taps from bubbling through the backdrop.
   - Include **Suggest an edit** with a pencil icon for everyone. Selecting it closes More options first, then opens the existing `SuggestEditSheet` for the current listing.
   - Include **Own this business?** with a shop icon only when the business features switch is on. Selecting it closes the sheet and navigates to the existing `/business/claim` page, where the user can search for the listing. The claim page currently supports only an existing `?claim=...` ID and has no listing-preselection parameter, so keep this navigation and `BusinessClaim` unchanged.
   - While the switch is off, still loading, unavailable or the app is running natively, omit the claim option entirely rather than showing it disabled. The existing `BusinessGate` remains responsible for access to the claim page.

## Verification
- Add focused business-access helper tests proving the claim option is available only for an enabled switch on web, and is hidden for off, loading, unavailable and native states.
- Run the relevant tests and check the build result.
- In the preview, check both a listing with a hero image and one without: Share, Save, More options and the admin pencil remain correctly placed and functional.
- Open More options and confirm **Suggest an edit** closes the menu and opens the existing suggestion form, which still submits as before.
- With the real business switch off, confirm the sheet contains no claim option for an admin or tester. Never change the real switch, even temporarily. Use a browser-only response fixture for the enabled state, confirm **Own this business?** appears and leads to `/business/claim`, and leave all live settings and data untouched.
- Check the About, Contact, Details and Location tabs at phone and desktop widths to confirm the old card is absent and nothing else moved.
- Append completion to `roadmap.md` without removing any entries, and record the shared More options placement in `AGENTS.md` if needed.

## Technical Details
- Extend `src/lib/businessAccess.ts` with a small hook/helper that reads the existing `business_features_enabled` RPC and combines it with `isNativeApp()`. Do not substitute `business_access_allowed()`: that also permits admins and testers while the global switch is off, which would violate this request.
- Keep More options and Suggest an Edit as separate open states. The suggestion option sets More options closed before setting the suggestion sheet open, preventing stacked dialogs.
- Reuse the existing `C.surface`, `C.heading`, `C.primary`, `C.divider`, `FONT` and `type` tokens. No new colours, fonts, routes, database columns or backend functions are needed.
