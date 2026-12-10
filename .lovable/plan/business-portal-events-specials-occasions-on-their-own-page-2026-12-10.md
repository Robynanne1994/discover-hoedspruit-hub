# Business portal: Events, Specials & Occasions on their own page

Moves the existing submissions section to a new page. No database, SQL or policy changes; the portal switch stays off and everything stays hidden on the phone app. Nothing is published.

## 1. Your Business page (/business)
- Each listing card keeps "Manage Listing" as the main brown button.
- Underneath it, a second full-width button "Events, Specials & Occasions" in the secondary style (transparent pill, tan outline and text), opening /business/listing/:id/posts.

## 2. New page /business/listing/:id/posts
- Wrapped in BusinessGate like the other business pages.
- PageHeader title "Events, Specials & Occasions", with the listing name as a small muted line beneath it (cleaner than squeezing both into the title).
- Small tan link "Edit Listing Details" at the top, going to /business/listing/:id.
- Loads the listing with get_managed_listing exactly as the Manage Listing page does; shows NotFound when the person cannot manage it.
- Renders PortalPostsSection unchanged: Add Event / Special / Occasion, "Used this month", the submissions list, Withdraw, Edit and Resubmit.
- Same background, 20px padding and 560px max width as the Manage Listing page.

## 3. Manage Listing page (/business/listing/:id)
- PortalPostsSection removed.
- Small tan link "Events, Specials & Occasions" at the top, going to the new page.
- Everything else unchanged.

## 4. Routing and notes
- New route beside the other /business routes in App.tsx.
- Add (never remove) an AGENTS.md rule and a roadmap.md line for the new page.

## Check
Signed in as the manager/admin of "Robyns Trading Test" at phone size: open /business, press both buttons, confirm the posts page shows the section and the Manage Listing page no longer does, and follow both top links between the pages.

## Technical details
- New file src/pages/business/BusinessListingPosts.tsx, reusing the same useQuery key and rpc call as BusinessListing.tsx so the cache is shared.
- Secondary button: PrimaryButton has no outline variant, so use a styled button matching the design system's secondary spec (48px, 1.5px #715A3D border, #715A3D text, press scale 0.97).
