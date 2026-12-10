# Redesign the post cards on Events, Specials & Occasions

Only the look of the cards under My Events / My Specials / My Occasions changes. The database, functions, quota rules and the Add Post form stay as they are.

## Each card
- White card, 16px corners, hairline border, padding 14px 16px, 12px between cards.
- Top row: title (16px bold) on the left; round status icon top right with a short status word beneath it. Withdrawn posts get a muted title.
- One muted line: calendar icon with the date ("Sat 12 Dec", year only when not this year; "Sat 19 – Sun 20 Dec" for a run; "No dates" when empty), then a clock icon with the start time for events and occasions. Specials show no time.
- Admin note box when there is one: soft red-orange for Needs changes, soft red for Rejected. The old "Changes Requested" heading goes.
- Footer with a hairline top border: billing tag left ("Included in plan", "Extra post · R50", or "Not charged" for rejected and withdrawn), action right ("Withdraw" outlined for waiting, "Edit and resubmit" solid dark for needs changes, nothing for rejected or withdrawn).
- The old "date · status · Included/Extra" line and the plain Withdraw link are removed.

## Status icons
Live (green, tick), Waiting (amber, clock), Needs changes (rust, pencil), Rejected (red, cross), Withdrawn (grey, back arrow), each with the full status as its screen-reader label. These colours come from your brief, so I treat them as approved exceptions to the brown-only palette, used only on these cards.

## "View in app" link
The submissions list does not currently know which live event, special or occasion an approved post became, so this link is left out for now, as your brief allows. Adding it later would need a small backend change to remember that link on approval.

## Check
Mobile at about 375px wide, signed in as the manager of Robyns Trading Test, making sure the footer tag and button sit on one line. Nothing published.

## Technical details
- src/lib/portalPosts.ts: add STATUS_STYLE map (bg, fg, icon name, short label) beside POST_STATUS_LABEL, plus pure helpers `postDateLabel(start, end, today)` and `postBillingTag(status, billing)`, with tests in portalPosts.test.ts.
- src/components/business/PortalPostsSection.tsx: replace the card markup inside the list only; reuse existing withdraw() and setEditing handlers; lucide Calendar, Clock, Check, Pencil, X, Undo2.
- my_portal_posts returns no live item id, so no link is rendered for approved posts.
