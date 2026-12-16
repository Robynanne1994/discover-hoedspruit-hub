# Connections Page Redesign

Redesign of the Followers and Following screens. All existing follow behaviour, privacy rules, the private account lock screen, loading skeletons and empty states stay. The "Connections" header and its divider stay exactly as they are, with no share button or handle added.

## What changes on the page

1. Tabs
   - Pill toggle in a rounded #D6CFBC container (4px padding), two equal 44px pills.
   - Active pill brown #423324 with white text, inactive transparent with brown text.
   - Count as a small number after the label ("Followers 2"); label only when the count is hidden.
   - Still links to the followers and following addresses.

2. Search
   - 48px pill field (#F5F0E4) under the tabs with a search icon on the left.
   - Placeholder "Search followers" or "Search following".
   - Filters the loaded list by display name and username, ignoring case. Cleared when the tab changes.
   - No match: the card shows: No one called "[query]" here.
   - Shown only when there is a list to search (not on the lock screen, while loading, or on the empty state).

3. Row buttons
   - Following them: outlined "Following" (white, 1px #D6CFBC border, dark text).
   - Pending: outlined "Requested"; tapping still withdraws the request.
   - Not following: solid brown "Follow Back" if they follow me, otherwise "Follow".
   - 36px tall, pill, 14px medium, no minimum width, never shrinks, so names only truncate when really long.

4. Unfollow confirmation for everyone
   - Tapping "Following" always opens a bottom sheet: white, 24px top corners, grab handle, 64px avatar centred, "Unfollow [name]?".
   - Private accounts keep the current line about requesting again. Public accounts: "You can follow them again any time."
   - Stacked full-width 52px buttons: "Unfollow" (solid brown), then "Cancel" (#F5F0E4).

5. Undo toast
   - "Unfollowed [name]" with an "Undo" action for about 5 seconds. Undo follows them again (a pending request for private accounts).

6. "Follows you" tag (own Following tab only)
   - Small tag under the handle: 12px, #F5F0E4 background, brown text, radius 8, padding 2px 8px.
   - Worked out from my followers list loaded once, not one lookup per row.

7. Remove a follower (own Followers tab only)
   - A vertical three-dot button at the end of each row, 44px touch target, labelled "More options for [name]".
   - Opens the same bottom sheet: "Remove [name]?", "They won't be told. They can follow you again later.", buttons "Remove Follower" and "Cancel".
   - On success the lists and counts refresh and a toast "Removed [name]" shows, without Undo.

8. List card
   - White card, radius 24, padding 4px 16px. Rows with 14px vertical padding and a #EFEAE0 divider between rows, none above the first.
   - 48px round avatar. No photo: initials on a warm tint (#EBCDB7, #DCD5C1 or #CFD8C4), chosen from the user id so it never changes for that person.
   - Name 16px medium, handle 13px #6E675B. Tapping the row still opens the profile.

9. Bottom card (own page only, replaces the current arrow button)
   - Followers: brown card (#423324, radius 24, padding 20). "Get More Followers" (22px white), "Send your profile to friends so they can see what you save and where you're going." (14px, 80% white), white pill "Share Profile" with an up-right arrow, using the existing share.
   - Following: white card (radius 24, padding 20). User-plus icon in a 48px #F5F0E4 circle, "Find People", "Search by name or handle", and a 44px brown circle arrow on the right. Same destination as now.

Someone else's Connections page gets the new tabs, search, card and buttons, but no three-dot menu, no "Follows you" tags and no bottom card.

## What I found while checking

- The brief says only the follower can delete a follow. The live rules already let the followed person delete a follow to them ("Users can remove their own followers"). The new remove_follower function is still added as asked, so the page has one clear, safe route.
- The follow-request clean-up only acts when the deleted follow was still pending, and even then it only removes the request card; it records nothing as declined. Removing an accepted follower is already ignored by it, so that trigger needs no change. This will be re-checked after the function is added.
- "Follow Back if they follow me" currently only works on my own Followers tab. Loading my followers list once makes it correct on every tab, including other people's pages.
- The brief says both "with Undo" and "without Undo" for the remove toast; the plan follows its last word: no Undo.
- New colours from the brief (#D6CFBC, #EFEAE0, #6E675B and the three avatar tints, one of them a soft sage) are taken as approved by you and kept to this page only.

## Technical details

- Database: one migration, SQL shown before it runs.
  - `public.remove_follower(_follower_id uuid) returns void`, SECURITY DEFINER, `search_path = public`; raises when not signed in; deletes from `follows` where `follower_id = _follower_id and following_id = auth.uid()`; no error when no row matches. Revoke from public and anon, grant execute to authenticated.
  - No change to `cleanup_follow_request_notification` or to any policy.
- `src/hooks/useFollows.ts`: export the shared invalidation used by `useFollowMutation`, add `useRemoveFollower()` calling the RPC and using the same invalidation.
- `src/lib/followList.ts` (new, with tests): `followButton(status, followsMe)` label and style rule, `filterFollowUsers(users, query)`, `avatarTint(userId)`, `unfollowBody(name, isPrivate)`.
- `src/components/follow/ConnectionSheet.tsx` (new): one bottom sheet for both Unfollow and Remove, built on the app's existing bottom-sheet pattern.
- `src/pages/FollowList.tsx`: new tabs, search state reset on tab change, restyled row and card, sheets replacing the AlertDialog, sonner toasts, my-followers set loaded once when signed in, the two bottom cards replacing `ArrowCta` here (search's Discover More keeps `ArrowCta`).
- Housekeeping: update the Social Community memory, the ArrowCta rule in AGENTS.md and roadmap.md.

## Checks

- Tests for the button rule, search filter, tint choice and body text.
- In the preview at 393px and 320px with a throwaway account and browser-only fixtures: both tabs, search and no-match line, unfollow sheet for a public and a private account, Undo, the "Follows you" tag, remove follower, someone else's page, lock screen and empty states. No real follows of yours are changed.
- Confirm in the database that removing an accepted follower leaves no declined-request record.

Nothing is published.
